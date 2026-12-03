import json
import os
import shutil
import sys
import time
import warnings
from pathlib import Path

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tif", ".tiff", ".webp"}
COMMON_TESSERACT_PATHS = (
    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
)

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

    tessdata_prefix = env("TESSDATA_PREFIX")
    if tessdata_prefix and os.path.isdir(tessdata_prefix):
        requested_langs = [part.strip() for part in language.split("+") if part.strip()]
        missing = [
            code
            for code in requested_langs
            if not os.path.isfile(os.path.join(tessdata_prefix, f"{code}.traineddata"))
        ]
        if missing:
            raise RuntimeError(
                f"OCR language pack(s) not installed: {', '.join(missing)}. "
                f"Download {', '.join(f'{c}.traineddata' for c in missing)} from tessdata_fast into "
                f"'{tessdata_prefix}', or switch the OCR language back to English (eng)."
            )

    with Image.open(file_path) as image:
        if getattr(image, "is_animated", False):
            image.seek(0)

        image = ImageOps.exif_transpose(image)
        image = image.convert("L")
        image = ImageOps.autocontrast(image)

        width, height = image.size
        if max(width, height) < 1600:
            image = image.resize((width * 2, height * 2), Image.Resampling.LANCZOS)

        text = pytesseract.image_to_string(image, lang=language, config=config)

    text = text.strip()
    return text or "*[No readable text found by local Tesseract OCR]*"


def convert_with_markitdown(file_path: str) -> dict[str, object]:
    result = MarkItDown(enable_plugins=True).convert_local(file_path)
    return {"markdown": result.text_content, "ocrEngine": None}


def convert_file(file_path: str) -> dict[str, object]:
    if is_image_file(file_path):
        return {"markdown": local_ocr_image(file_path), "ocrEngine": "tesseract"}

    return convert_with_markitdown(file_path)


def main():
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
                "pageCount": None,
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
