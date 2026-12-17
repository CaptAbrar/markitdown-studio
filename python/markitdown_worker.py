import io
import json
import os
import re
import shutil
import sys
import tempfile
import time
import warnings
from pathlib import Path

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tif", ".tiff", ".webp"}
PDF_EXTENSIONS = {".pdf"}
TEXT_FALLBACK_EXTENSIONS = {
    ".txt",
    ".md",
    ".markdown",
    ".csv",
    ".tsv",
    ".json",
    ".jsonl",
    ".xml",
    ".html",
    ".htm",
    ".yaml",
    ".yml",
    ".ini",
    ".cfg",
    ".log",
    ".rst",
    ".tex",
    ".py",
    ".js",
    ".ts",
    ".jsx",
    ".tsx",
    ".css",
    ".sql",
}
COMMON_TESSERACT_PATHS = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
)


def configure_utf8_stdio() -> None:
    os.environ.setdefault("PYTHONUTF8", "1")
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


configure_utf8_stdio()

PAGE_NUMBER_LINE_RE = re.compile(
    r"^(?:[-–—•·|]*\s*)?(?:(?:page|p\.?|pg\.?)\s*\d+(?:\s*(?:of|/)\s*\d+)?|"
    r"\d{1,4}(?:\s*(?:/|of)\s*\d{1,4})?|[ivxlcdm]{1,6})(?:\s*[-–—•·|]*)?$",
    re.IGNORECASE,
)
DATE_TOKEN_RE = re.compile(
    r"\b(?:\d{1,4}[/\-.]\d{1,2}[/\-.]\d{1,4}|"
    r"\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{2,4}|"
    r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{2,4}|"
    r"\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?)\b",
    re.IGNORECASE,
)
PAGE_TOKEN_RE = re.compile(
    r"\b(?:page|pg\.?|p\.?)\s*\d+(?:\s*(?:of|/)\s*\d+)?\b",
    re.IGNORECASE,
)
URL_TOKEN_RE = re.compile(r"https?://\S+", re.IGNORECASE)
PAGE_MARKER_RE = re.compile(r"^\s*(?:<!--\s*page\s+\d+\s*-->|-{3,})\s*$", re.IGNORECASE)

warnings.filterwarnings(
    "ignore",
    message="Couldn't find ffmpeg or avconv - defaulting to ffmpeg, but may not work",
    category=RuntimeWarning,
)

from markitdown import MarkItDown


def env(name: str) -> str | None:
    value = os.getenv(name)
    if value is None:
        return None
    value = value.strip()
    return value or None


def is_image_file(file_path: str) -> bool:
    return Path(file_path).suffix.lower() in IMAGE_EXTENSIONS


def is_pdf_file(file_path: str) -> bool:
    return Path(file_path).suffix.lower() in PDF_EXTENSIONS


def is_header_or_page_noise_line(raw_line: str) -> bool:
    line = " ".join((raw_line or "").strip().split())
    if not line:
        return True
    if PAGE_MARKER_RE.match(line) or PAGE_NUMBER_LINE_RE.match(line):
        return True

    non_ws_len = len("".join(line.split()))
    if non_ws_len <= 60:
        stripped = URL_TOKEN_RE.sub(" ", line)
        stripped = DATE_TOKEN_RE.sub(" ", stripped)
        stripped = PAGE_TOKEN_RE.sub(" ", stripped)
        stripped = re.sub(r"\d+", " ", stripped)
        remaining_letters = sum(1 for ch in stripped if ch.isalpha())
        if remaining_letters <= 4:
            return True

    return False


def needs_pdf_ocr_fallback(text_content: str | None) -> bool:
    raw_text = (text_content or "").strip()
    if not raw_text:
        return True

    segments = [seg for seg in raw_text.split("\f")] if "\f" in raw_text else [raw_text]
    page_lines: list[list[str]] = []
    total_non_ws = 0

    for seg in segments:
        lines = [" ".join(ln.strip().split()) for ln in seg.splitlines()]
        non_empty = [ln for ln in lines if ln and not PAGE_MARKER_RE.match(ln)]
        page_lines.append(non_empty)
        for ln in non_empty:
            total_non_ws += len("".join(ln.split()))

    if total_non_ws < 25:
        return True

    page_count = max(1, len(page_lines))
    if page_count >= 2 and (total_non_ws / page_count) <= 35:
        return True

    repeated_headers: set[str] = set()
    if page_count >= 2:
        line_page_counts: dict[str, int] = {}
        repeat_threshold = max(2, (page_count + 1) // 2)
        for lines_on_page in page_lines:
            seen_on_page: set[str] = set()
            for ln in lines_on_page:
                norm = ln.lower()
                if len(norm) > 80 or norm in seen_on_page:
                    continue
                seen_on_page.add(norm)
                line_page_counts[norm] = line_page_counts.get(norm, 0) + 1
        repeated_headers = {k for k, cnt in line_page_counts.items() if cnt >= repeat_threshold}

    substantive_lines = 0
    substantive_chars = 0
    for lines_on_page in page_lines:
        for ln in lines_on_page:
            if is_header_or_page_noise_line(ln):
                continue
            if ln.lower() in repeated_headers:
                continue
            substantive_lines += 1
            substantive_chars += len("".join(ln.split()))

    if substantive_lines == 0:
        return True
    if page_count >= 2 and (substantive_chars / page_count) <= 20:
        return True

    return False


def configure_tesseract(pytesseract_module):
    configured_path = env("TESSERACT_CMD")
    detected_path = shutil.which("tesseract")
    fallback_path = next((path for path in COMMON_TESSERACT_PATHS if os.path.isfile(path)), None)
    tesseract_path = configured_path or detected_path or fallback_path

    if tesseract_path:
        pytesseract_module.pytesseract.tesseract_cmd = tesseract_path

    try:
        pytesseract_module.get_tesseract_version()
    except Exception as exc:
        raise RuntimeError(
            "Local OCR requires the free Tesseract OCR engine. Install Tesseract for Windows, "
            "add it to PATH, or set TESSERACT_CMD to the full tesseract.exe path."
        ) from exc


def sanitize_utf8_text(value: str | bytes | None) -> str:
    if value is None:
        return ""
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    return value.encode("utf-8", errors="replace").decode("utf-8")


def is_unicode_decode_error(exc: BaseException) -> bool:
    seen: set[int] = set()
    current: BaseException | None = exc
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        if isinstance(current, UnicodeDecodeError):
            return True
        if "codec can't decode byte" in str(current):
            return True
        current = current.__cause__ or current.__context__
    return False


def read_text_utf8_safe(file_path: str) -> str:
    with open(file_path, "rb") as handle:
        raw_bytes = handle.read()
    try:
        return raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw_bytes.decode("utf-8", errors="replace")


def get_user_tessdata_dir() -> str | None:
    configured = env("MARKITDOWN_USER_TESSDATA_DIR")
    if configured:
        return configured
    local_app_data = env("LOCALAPPDATA")
    if local_app_data:
        return os.path.join(local_app_data, "MarkItDown", "tessdata")
    return None


def get_bundled_tessdata_dir() -> str | None:
    return env("MARKITDOWN_BUNDLED_TESSDATA_DIR") or env("TESSDATA_PREFIX")


def resolve_tessdata_dir(language: str) -> str | None:
    requested_langs = [part.strip() for part in language.split("+") if part.strip()]
    if not requested_langs:
        return None

    user_dir = get_user_tessdata_dir()
    bundled_dir = get_bundled_tessdata_dir()
    explicit_user_dir = env("MARKITDOWN_USER_TESSDATA_DIR")

    has_user_dir = bool(user_dir and os.path.isdir(user_dir))
    has_bundled_dir = bool(bundled_dir and os.path.isdir(bundled_dir))

    if not explicit_user_dir and not has_user_dir and not has_bundled_dir:
        return None

    def has_pack(directory: str | None, code: str) -> bool:
        return bool(directory and os.path.isfile(os.path.join(directory, f"{code}.traineddata")))

    missing = [
        code
        for code in requested_langs
        if not has_pack(user_dir, code) and not has_pack(bundled_dir, code)
    ]
    if missing:
        target_dir = user_dir or r"%LOCALAPPDATA%\MarkItDown\tessdata"
        raise RuntimeError(
            f"OCR language pack(s) not installed: {', '.join(missing)}. "
            f"Download {', '.join(f'{c}.traineddata' for c in missing)} from tessdata_fast into "
            f"'{target_dir}', or switch the OCR language back to English (eng)."
        )

    if user_dir and all(has_pack(user_dir, code) for code in requested_langs):
        return user_dir

    needs_user_pack = any(has_pack(user_dir, code) and not has_pack(bundled_dir, code) for code in requested_langs)
    if needs_user_pack and user_dir:
        os.makedirs(user_dir, exist_ok=True)
        for code in requested_langs:
            user_pack = os.path.join(user_dir, f"{code}.traineddata")
            bundled_pack = os.path.join(bundled_dir, f"{code}.traineddata") if bundled_dir else ""
            if not os.path.isfile(user_pack) and bundled_pack and os.path.isfile(bundled_pack):
                shutil.copy2(bundled_pack, user_pack)
        return user_dir

    if has_bundled_dir:
        return bundled_dir

    return user_dir if has_user_dir else None


def local_ocr_image(file_path: str) -> str:
    try:
        import pytesseract
        from PIL import Image, ImageOps
    except ImportError as exc:
        raise RuntimeError(
            "Local OCR requires Python packages Pillow and pytesseract. Install them with: "
            "py -m pip install pillow pytesseract"
        ) from exc

    configure_tesseract(pytesseract)

    language = env("TESSERACT_LANG") or "eng"
    config = env("TESSERACT_CONFIG") or "--oem 3 --psm 6"

    resolved_tessdata_dir = resolve_tessdata_dir(language)
    if resolved_tessdata_dir and "--tessdata-dir" not in config:
        posix_dir = Path(resolved_tessdata_dir).as_posix()
        config = f'{config} --tessdata-dir "{posix_dir}"'

    with Image.open(file_path) as image:
        if getattr(image, "is_animated", False):
            image.seek(0)

        image = ImageOps.exif_transpose(image)
        image = image.convert("L")
        image = ImageOps.autocontrast(image)

        width, height = image.size
        if max(width, height) < 1600:
            image = image.resize((width * 2, height * 2), Image.Resampling.LANCZOS)

        previous_tessdata = os.environ.get("TESSDATA_PREFIX")
        if resolved_tessdata_dir:
            os.environ["TESSDATA_PREFIX"] = resolved_tessdata_dir
        try:
            text = pytesseract.image_to_string(image, lang=language, config=config)
        finally:
            if resolved_tessdata_dir:
                if previous_tessdata is None:
                    os.environ.pop("TESSDATA_PREFIX", None)
                else:
                    os.environ["TESSDATA_PREFIX"] = previous_tessdata

    text = sanitize_utf8_text(text).strip()
    return text or "*[No readable text found by local Tesseract OCR]*"


def rasterize_pdf_to_pngs(file_path: str, temp_dir: str) -> list[str]:
    page_paths: list[str] = []

    try:
        import fitz  # PyMuPDF

        with fitz.open(file_path) as doc:
            matrix = fitz.Matrix(2.0, 2.0)
            for idx, page in enumerate(doc, start=1):
                pix = page.get_pixmap(matrix=matrix, alpha=False)
                out_path = os.path.join(temp_dir, f"page_{idx:04d}.png")
                pix.save(out_path)
                page_paths.append(out_path)
        return page_paths
    except ImportError:
        pass

    try:
        import pypdfium2

        pdf = pypdfium2.PdfDocument(file_path)
        try:
            for idx in range(len(pdf)):
                page = pdf[idx]
                bitmap = page.render(scale=2.0)
                pil_image = bitmap.to_pil()
                out_path = os.path.join(temp_dir, f"page_{idx + 1:04d}.png")
                pil_image.save(out_path, format="PNG")
                page_paths.append(out_path)
                page.close()
        finally:
            pdf.close()
        return page_paths
    except ImportError:
        pass

    try:
        from pdf2image import convert_from_path

        images = convert_from_path(file_path, dpi=200)
        for idx, image in enumerate(images, start=1):
            out_path = os.path.join(temp_dir, f"page_{idx:04d}.png")
            image.save(out_path, format="PNG")
            page_paths.append(out_path)
        return page_paths
    except ImportError as exc:
        raise RuntimeError(
            "Scanned PDF OCR fallback requires PyMuPDF (pymupdf), pypdfium2, or pdf2image to rasterize PDF pages."
        ) from exc


def local_ocr_pdf(file_path: str) -> dict[str, object]:
    with tempfile.TemporaryDirectory(prefix="markitdown_pdf_ocr_") as temp_dir:
        page_paths = rasterize_pdf_to_pngs(file_path, temp_dir)
        page_count = len(page_paths)
        if page_count == 0:
            return {
                "markdown": "*[No readable pages found in PDF for local Tesseract OCR]*",
                "ocrEngine": "tesseract",
                "pageCount": 0,
            }

        sections = [f"# {Path(file_path).stem}"]
        for idx, png_path in enumerate(page_paths, start=1):
            ocr_text = local_ocr_image(png_path)
            sections.append(f"<!-- Page {idx} -->\n\n{ocr_text}")
            if idx < page_count:
                sections.append("---")

        return {
            "markdown": "\n\n".join(sections),
            "ocrEngine": "tesseract",
            "pageCount": page_count,
        }


def convert_with_markitdown(file_path: str) -> dict[str, object]:
    if is_pdf_file(file_path) and env("MARKITDOWN_FORCE_OCR") == "1":
        return local_ocr_pdf(file_path)

    converter = MarkItDown(enable_plugins=True)
    try:
        result = converter.convert_local(file_path)
        text_content = sanitize_utf8_text(result.text_content)
    except Exception as exc:
        if not is_unicode_decode_error(exc) or is_pdf_file(file_path) or is_image_file(file_path):
            raise
        ext = Path(file_path).suffix.lower()
        with open(file_path, "rb") as handle:
            raw_bytes = handle.read()
        if ext not in TEXT_FALLBACK_EXTENSIONS and b"\x00" in raw_bytes:
            raise
        safe_text = read_text_utf8_safe(file_path)
        text_content = safe_text
        if hasattr(converter, "convert_stream"):
            try:
                stream_result = converter.convert_stream(
                    io.BytesIO(safe_text.encode("utf-8")),
                    file_extension=ext or ".txt",
                )
                stream_text = sanitize_utf8_text(getattr(stream_result, "text_content", ""))
                if stream_text.strip():
                    text_content = stream_text
            except Exception:
                text_content = safe_text

    if is_pdf_file(file_path) and needs_pdf_ocr_fallback(text_content):
        return local_ocr_pdf(file_path)

    return {"markdown": text_content, "ocrEngine": None, "pageCount": None}


def convert_file(file_path: str) -> dict[str, object]:
    if is_image_file(file_path):
        return {"markdown": local_ocr_image(file_path), "ocrEngine": "tesseract", "pageCount": None}

    return convert_with_markitdown(file_path)


def main():
    configure_utf8_stdio()
    if len(sys.argv) != 2:
        raise ValueError("Expected one local file path")

    file_path = os.path.abspath(sys.argv[1])
    if not os.path.isfile(file_path):
        raise FileNotFoundError(file_path)

    started = time.perf_counter()
    result = convert_file(file_path)
    print(
        json.dumps(
            {
                "markdown": result["markdown"],
                "pageCount": result.get("pageCount"),
                "processingTimeMs": round((time.perf_counter() - started) * 1000),
                "ocrEngine": result["ocrEngine"],
            }
        )
    )


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
