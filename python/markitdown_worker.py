import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import warnings
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tif", ".tiff", ".webp"}
PDF_EXTENSIONS = {".pdf"}
DOCX_EXTENSIONS = {".docx"}
AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a"}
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
FENCE_LINE_RE = re.compile(r"^\s*(`{3,}|~{3,})")
DOCX_BASE64_IMAGE_RE = re.compile(
    r"!\[(?P<alt>[^\]]*)\]\(\s*<?data:image/(?P<fmt>[a-zA-Z0-9.+-]+);base64[^)]*\)",
    re.IGNORECASE,
)
DOCX_LIST_ITEM_RE = re.compile(
    r"^(?P<indent>[ \t]*)(?P<marker>(?:[-*+]\s+)+\d+\\?[.)]\s+|(?:[-*+]\s+)|\d+\\?[.)]\s+)(?P<body>.+)$"
)
DOCX_EMBEDDED_IMAGE_PLACEHOLDER_RE = re.compile(r"\*\[Embedded Image #\d+[^\]]*\]\*")
DOCX_MULTILEVEL_PREFIX_RE = re.compile(r"^\d+(?:\.\d+)+(?:\.)?$")
AUDIO_METADATA_HEADER_RE = re.compile(
    r"^\s*(?:##\s*Audio Metadata\b|(?:-\s*)?(?:\*\*)?(?:Title|Artist|Author|Album|Album Artist|Duration|Media Type|Audio Bitrate|Sample Rate)(?:\*\*)?\s*:)",
    re.IGNORECASE | re.MULTILINE,
)
AUDIO_TRANSCRIPT_HEADING_RE = re.compile(r"^\s*#{1,6}\s*Audio Transcript\b", re.IGNORECASE | re.MULTILINE)
OOXML_W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
OOXML_W = f"{{{OOXML_W_NS}}}"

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


def is_docx_file(file_path: str) -> bool:
    return Path(file_path).suffix.lower() in DOCX_EXTENSIONS


def is_audio_file(file_path: str) -> bool:
    return Path(file_path).suffix.lower() in AUDIO_EXTENSIONS


def _format_audio_duration(raw_seconds: object) -> str | None:
    if raw_seconds is None or raw_seconds == "":
        return None
    try:
        seconds = float(str(raw_seconds).strip())
    except (TypeError, ValueError):
        return None
    if math.isnan(seconds) or math.isinf(seconds) or seconds < 0:
        return None
    if 0 < seconds < 1:
        return f"{seconds:.2f}s"
    total_seconds = int(round(seconds))
    hours, rem = divmod(total_seconds, 3600)
    minutes, secs = divmod(rem, 60)
    if hours > 0:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


def _clean_metadata_value(value: object) -> str:
    if value is None:
        return ""
    cleaned = sanitize_utf8_text(str(value))
    return " ".join(cleaned.split()).strip()


def extract_audio_metadata_ffprobe(file_path: str) -> dict[str, str]:
    ffprobe_cmd = shutil.which("ffprobe")
    if not ffprobe_cmd:
        return {}

    try:
        completed = subprocess.run(
            [
                ffprobe_cmd,
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_format",
                "-show_streams",
                file_path,
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return {}

    if completed.returncode != 0:
        return {}

    raw_output = sanitize_utf8_text(completed.stdout).strip()
    if not raw_output:
        return {}

    try:
        payload = json.loads(raw_output)
    except (ValueError, TypeError):
        return {}

    if not isinstance(payload, dict):
        return {}

    fmt = payload.get("format") if isinstance(payload.get("format"), dict) else {}
    streams = payload.get("streams") if isinstance(payload.get("streams"), list) else []
    audio_stream = next(
        (
            stream
            for stream in streams
            if isinstance(stream, dict) and str(stream.get("codec_type", "")).lower() == "audio"
        ),
        {},
    )

    # Collect tags case-insensitively (format.tags first, then audio stream tags as fallback)
    normalized_tags: dict[str, str] = {}
    for tag_source in (fmt.get("tags"), audio_stream.get("tags")):
        if not isinstance(tag_source, dict):
            continue
        for raw_key, raw_val in tag_source.items():
            key_lower = str(raw_key).strip().lower()
            val_clean = _clean_metadata_value(raw_val)
            if key_lower and val_clean and key_lower not in normalized_tags:
                normalized_tags[key_lower] = val_clean

    metadata: dict[str, str] = {}
    tag_fields = (
        ("Title", ("title",)),
        ("Artist", ("artist", "performer", "author")),
        ("Album", ("album",)),
        ("Album Artist", ("album_artist", "albumartist", "album artist")),
        ("Date", ("date", "year", "creation_time")),
        ("Genre", ("genre",)),
        ("Track", ("track", "tracknumber")),
        ("Comment", ("comment", "description")),
    )
    for label, candidate_keys in tag_fields:
        for candidate in candidate_keys:
            if candidate in normalized_tags:
                metadata[label] = normalized_tags[candidate]
                break

    duration = _format_audio_duration(fmt.get("duration") or audio_stream.get("duration"))
    if duration:
        metadata["Duration"] = duration

    codec_name = _clean_metadata_value(audio_stream.get("codec_name"))
    if codec_name:
        metadata["Codec"] = codec_name.upper()

    raw_sample_rate = audio_stream.get("sample_rate")
    if raw_sample_rate is not None and str(raw_sample_rate).strip():
        try:
            sample_rate_hz = int(round(float(str(raw_sample_rate).strip())))
            if sample_rate_hz > 0:
                metadata["Sample Rate"] = f"{sample_rate_hz} Hz"
        except (TypeError, ValueError):
            pass

    raw_channels = audio_stream.get("channels")
    if raw_channels is not None and str(raw_channels).strip():
        try:
            channels = int(raw_channels)
            if channels > 0:
                layout = _clean_metadata_value(audio_stream.get("channel_layout"))
                if not layout:
                    if channels == 1:
                        layout = "mono"
                    elif channels == 2:
                        layout = "stereo"
                metadata["Channels"] = f"{channels} ({layout})" if layout else str(channels)
        except (TypeError, ValueError):
            pass

    raw_bitrate = audio_stream.get("bit_rate") or fmt.get("bit_rate")
    if raw_bitrate is not None and str(raw_bitrate).strip():
        try:
            bitrate_bps = float(str(raw_bitrate).strip())
            if bitrate_bps > 0:
                bitrate_kbps = max(1, int(round(bitrate_bps / 1000.0)))
                metadata["Bitrate"] = f"{bitrate_kbps} kbps"
        except (TypeError, ValueError):
            pass

    return metadata


def prepend_audio_metadata_if_missing(text_content: str, file_path: str) -> str:
    content = text_content or ""
    if not is_audio_file(file_path):
        return content

    transcript_match = AUDIO_TRANSCRIPT_HEADING_RE.search(content)
    header_region = content[: transcript_match.start()] if transcript_match else content
    if AUDIO_METADATA_HEADER_RE.search(header_region):
        return content

    metadata = extract_audio_metadata_ffprobe(file_path)
    if not metadata:
        return content

    meta_lines = ["## Audio Metadata", ""]
    for key, value in metadata.items():
        meta_lines.append(f"- **{key}:** {value}")
    meta_block = "\n".join(meta_lines)

    body = content.lstrip("\r\n")
    if body.strip():
        return f"{meta_block}\n\n{body}"
    return meta_block


def _normalize_image_format(raw_fmt: str) -> str:
    cleaned = (raw_fmt or "").strip().lower()
    if cleaned == "svg+xml":
        return "SVG"
    if cleaned.startswith("x-"):
        cleaned = cleaned[2:]
    if "+" in cleaned:
        cleaned = cleaned.split("+", 1)[0]
    return (cleaned or "IMAGE").upper()


def _split_fenced_segments(text: str) -> list[tuple[bool, str]]:
    if not text:
        return []
    lines = text.splitlines(keepends=True)
    segments: list[tuple[bool, str]] = []
    buf: list[str] = []
    in_fence = False
    fence_char = ""
    fence_len = 0

    for line in lines:
        stripped = line.strip()
        fence_match = FENCE_LINE_RE.match(stripped)
        if fence_match:
            marker = fence_match.group(1)
            if not in_fence:
                if buf:
                    segments.append((False, "".join(buf)))
                    buf = []
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
                buf.append(line)
                continue
            if marker[0] == fence_char and len(marker) >= fence_len and stripped == marker:
                buf.append(line)
                segments.append((True, "".join(buf)))
                buf = []
                in_fence = False
                fence_char = ""
                fence_len = 0
                continue
        buf.append(line)

    if buf:
        segments.append((in_fence, "".join(buf)))
    return segments


def replace_docx_base64_images(text_content: str) -> str:
    if not text_content:
        return text_content or ""

    counter = 0

    def _replace(match: re.Match[str]) -> str:
        nonlocal counter
        counter += 1
        fmt = _normalize_image_format(match.group("fmt"))
        alt_clean = " ".join((match.group("alt") or "").split()).replace("*", "").strip()
        if alt_clean:
            return f"*[Embedded Image #{counter} ({fmt}): {alt_clean}]*"
        return f"*[Embedded Image #{counter} ({fmt}) omitted from text-only Markdown]*"

    out_parts: list[str] = []
    for is_fence, chunk in _split_fenced_segments(text_content):
        if is_fence:
            out_parts.append(chunk)
        else:
            out_parts.append(DOCX_BASE64_IMAGE_RE.sub(_replace, chunk))
    return "".join(out_parts)


def _format_ooxml_counter(value: int, num_fmt: str) -> str:
    n = max(1, value)
    fmt = (num_fmt or "decimal").strip()
    if fmt == "decimalZero":
        return f"{n:02d}"
    if fmt in ("lowerLetter", "upperLetter"):
        chars: list[str] = []
        rem = n
        while rem > 0:
            rem, mod = divmod(rem - 1, 26)
            chars.append(chr(ord("a") + mod))
        label = "".join(reversed(chars))
        return label.upper() if fmt == "upperLetter" else label
    if fmt in ("lowerRoman", "upperRoman"):
        numerals = (
            (1000, "M"),
            (900, "CM"),
            (500, "D"),
            (400, "CD"),
            (100, "C"),
            (90, "XC"),
            (50, "L"),
            (40, "XL"),
            (10, "X"),
            (9, "IX"),
            (5, "V"),
            (4, "IV"),
            (1, "I"),
        )
        rem = n
        roman_parts: list[str] = []
        for arabic, symbol in numerals:
            while rem >= arabic:
                roman_parts.append(symbol)
                rem -= arabic
        roman = "".join(roman_parts)
        return roman.lower() if fmt == "lowerRoman" else roman
    return str(n)


def _normalize_docx_match_text(text: str) -> str:
    cleaned = DOCX_EMBEDDED_IMAGE_PLACEHOLDER_RE.sub(" ", text or "")
    cleaned = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", cleaned)
    cleaned = re.sub(r"\\([\\`*_{}\[\]()#+\-.!|])", r"\1", cleaned)
    cleaned = cleaned.replace("**", "").replace("__", "").replace("`", "")
    cleaned = re.sub(r"(?<!\w)[*_]+|[*_]+(?!\w)", "", cleaned)
    return " ".join(cleaned.split()).strip().lower()


def _parse_docx_style_numbering(zf: zipfile.ZipFile) -> dict[str, tuple[str | None, int | None]]:
    if "word/styles.xml" not in zf.namelist():
        return {}
    root = ET.fromstring(zf.read("word/styles.xml"))
    direct: dict[str, tuple[str | None, int | None]] = {}
    based_on: dict[str, str] = {}

    for style in root.findall(f"{OOXML_W}style"):
        style_id = style.attrib.get(f"{OOXML_W}styleId")
        if not style_id:
            continue
        parent_el = style.find(f"{OOXML_W}basedOn")
        if parent_el is not None:
            parent_id = parent_el.attrib.get(f"{OOXML_W}val")
            if parent_id:
                based_on[style_id] = parent_id

        p_pr = style.find(f"{OOXML_W}pPr")
        num_pr = p_pr.find(f"{OOXML_W}numPr") if p_pr is not None else None
        if num_pr is not None:
            num_id_el = num_pr.find(f"{OOXML_W}numId")
            ilvl_el = num_pr.find(f"{OOXML_W}ilvl")
            num_id = num_id_el.attrib.get(f"{OOXML_W}val") if num_id_el is not None else None
            ilvl: int | None = None
            if ilvl_el is not None:
                try:
                    ilvl = int(ilvl_el.attrib.get(f"{OOXML_W}val", "0"))
                except ValueError:
                    ilvl = 0
            direct[style_id] = (num_id, ilvl)

    resolved: dict[str, tuple[str | None, int | None]] = {}

    def resolve(sid: str, seen: set[str]) -> tuple[str | None, int | None]:
        if sid in resolved:
            return resolved[sid]
        if sid in seen:
            return (None, None)
        seen.add(sid)
        num_id, ilvl = direct.get(sid, (None, None))
        if (num_id is None or ilvl is None) and sid in based_on:
            p_num_id, p_ilvl = resolve(based_on[sid], seen)
            if num_id is None:
                num_id = p_num_id
            if ilvl is None:
                ilvl = p_ilvl
        resolved[sid] = (num_id, ilvl)
        return resolved[sid]

    for sid in set(direct.keys()) | set(based_on.keys()):
        resolve(sid, set())
    return resolved


def _extract_ooxml_paragraph_text(p_el: ET.Element) -> str:
    parts: list[str] = []
    for elem in p_el.iter():
        tag = elem.tag
        if tag == f"{OOXML_W}t" and elem.text:
            parts.append(elem.text)
        elif tag in (f"{OOXML_W}tab", f"{OOXML_W}br", f"{OOXML_W}cr"):
            parts.append(" ")
    return " ".join("".join(parts).split()).strip()


def extract_docx_outline_entries(file_path: str | None) -> list[dict[str, object]]:
    if not file_path or not os.path.isfile(file_path):
        return []

    try:
        with zipfile.ZipFile(file_path, "r") as zf:
            names = set(zf.namelist())
            if "word/document.xml" not in names or "word/numbering.xml" not in names:
                return []

            numbering_root = ET.fromstring(zf.read("word/numbering.xml"))
            abstract_levels: dict[str, dict[int, dict[str, object]]] = {}
            for abstract_num in numbering_root.findall(f"{OOXML_W}abstractNum"):
                abs_id = abstract_num.attrib.get(f"{OOXML_W}abstractNumId")
                if abs_id is None:
                    continue
                levels: dict[int, dict[str, object]] = {}
                for lvl in abstract_num.findall(f"{OOXML_W}lvl"):
                    try:
                        ilvl = int(lvl.attrib.get(f"{OOXML_W}ilvl", "0"))
                    except ValueError:
                        continue
                    start_el = lvl.find(f"{OOXML_W}start")
                    fmt_el = lvl.find(f"{OOXML_W}numFmt")
                    text_el = lvl.find(f"{OOXML_W}lvlText")
                    restart_el = lvl.find(f"{OOXML_W}lvlRestart")

                    start_val = 1
                    if start_el is not None:
                        try:
                            start_val = int(start_el.attrib.get(f"{OOXML_W}val", "1"))
                        except ValueError:
                            start_val = 1

                    num_fmt = fmt_el.attrib.get(f"{OOXML_W}val", "decimal") if fmt_el is not None else "decimal"
                    lvl_text = text_el.attrib.get(f"{OOXML_W}val", f"%{ilvl + 1}.") if text_el is not None else f"%{ilvl + 1}."

                    lvl_restart: int | None = None
                    if restart_el is not None:
                        try:
                            lvl_restart = int(restart_el.attrib.get(f"{OOXML_W}val", ""))
                        except ValueError:
                            lvl_restart = None

                    levels[ilvl] = {
                        "start": start_val,
                        "numFmt": num_fmt,
                        "lvlText": lvl_text,
                        "lvlRestart": lvl_restart,
                    }
                abstract_levels[abs_id] = levels

            num_to_abstract: dict[str, str] = {}
            num_start_overrides: dict[str, dict[int, int]] = {}
            for num_el in numbering_root.findall(f"{OOXML_W}num"):
                num_id = num_el.attrib.get(f"{OOXML_W}numId")
                abs_el = num_el.find(f"{OOXML_W}abstractNumId")
                if num_id is None or abs_el is None:
                    continue
                abs_id = abs_el.attrib.get(f"{OOXML_W}val")
                if abs_id is None:
                    continue
                num_to_abstract[num_id] = abs_id
                overrides: dict[int, int] = {}
                for lvl_override in num_el.findall(f"{OOXML_W}lvlOverride"):
                    start_ov = lvl_override.find(f"{OOXML_W}startOverride")
                    if start_ov is None:
                        continue
                    try:
                        ov_ilvl = int(lvl_override.attrib.get(f"{OOXML_W}ilvl", "0"))
                        ov_start = int(start_ov.attrib.get(f"{OOXML_W}val", "1"))
                        overrides[ov_ilvl] = ov_start
                    except ValueError:
                        continue
                if overrides:
                    num_start_overrides[num_id] = overrides

            style_numbering = _parse_docx_style_numbering(zf)
            doc_root = ET.fromstring(zf.read("word/document.xml"))
            body = doc_root.find(f"{OOXML_W}body")
            if body is None:
                return []

            counters_by_num: dict[str, dict[int, int]] = {}
            entries: list[dict[str, object]] = []

            def walk_paragraphs(container: ET.Element) -> list[ET.Element]:
                collected: list[ET.Element] = []
                for child in list(container):
                    if child.tag == f"{OOXML_W}p":
                        collected.append(child)
                    elif child.tag == f"{OOXML_W}tbl":
                        continue
                    elif child.tag in (f"{OOXML_W}sdt", f"{OOXML_W}sdtContent"):
                        collected.extend(walk_paragraphs(child))
                return collected

            for p_el in walk_paragraphs(body):
                p_pr = p_el.find(f"{OOXML_W}pPr")
                num_id: str | None = None
                ilvl: int | None = None

                if p_pr is not None:
                    num_pr = p_pr.find(f"{OOXML_W}numPr")
                    if num_pr is not None:
                        num_id_el = num_pr.find(f"{OOXML_W}numId")
                        ilvl_el = num_pr.find(f"{OOXML_W}ilvl")
                        if num_id_el is not None:
                            num_id = num_id_el.attrib.get(f"{OOXML_W}val")
                        if ilvl_el is not None:
                            try:
                                ilvl = int(ilvl_el.attrib.get(f"{OOXML_W}val", "0"))
                            except ValueError:
                                ilvl = 0

                    if num_id is None:
                        p_style = p_pr.find(f"{OOXML_W}pStyle")
                        if p_style is not None:
                            sid = p_style.attrib.get(f"{OOXML_W}val")
                            if sid and sid in style_numbering:
                                s_num_id, s_ilvl = style_numbering[sid]
                                num_id = s_num_id
                                if ilvl is None:
                                    ilvl = s_ilvl

                if not num_id or num_id == "0":
                    continue
                if ilvl is None:
                    ilvl = 0

                abs_id = num_to_abstract.get(num_id)
                if abs_id is None:
                    continue
                levels = abstract_levels.get(abs_id)
                if not levels or ilvl not in levels:
                    continue

                para_text = _extract_ooxml_paragraph_text(p_el)
                if not para_text:
                    continue

                lvl_def = levels[ilvl]
                num_fmt = str(lvl_def.get("numFmt", "decimal"))
                if num_fmt in ("bullet", "none"):
                    continue

                counters = counters_by_num.setdefault(num_id, {})
                overrides = num_start_overrides.get(num_id, {})
                start_val = overrides.get(ilvl, int(lvl_def.get("start", 1)))

                if ilvl in counters:
                    counters[ilvl] += 1
                else:
                    counters[ilvl] = start_val

                # Reset deeper levels according to OOXML lvlRestart rules
                for deeper_lvl in list(counters.keys()):
                    if deeper_lvl <= ilvl:
                        continue
                    deeper_def = levels.get(deeper_lvl, {})
                    restart_rule = deeper_def.get("lvlRestart")
                    if restart_rule == 0:
                        continue
                    if restart_rule is None or ilvl < int(restart_rule):
                        del counters[deeper_lvl]

                # Ensure higher levels referenced by lvlText have initialized values
                lvl_text = str(lvl_def.get("lvlText", f"%{ilvl + 1}."))

                def _subst_level(m: re.Match[str]) -> str:
                    ref_idx = int(m.group(1)) - 1
                    ref_def = levels.get(ref_idx, {})
                    ref_fmt = str(ref_def.get("numFmt", "decimal"))
                    ref_start = overrides.get(ref_idx, int(ref_def.get("start", 1)))
                    ref_val = counters.get(ref_idx, ref_start)
                    return _format_ooxml_counter(ref_val, ref_fmt)

                rendered_prefix = re.sub(r"%([1-9])", _subst_level, lvl_text).strip()
                if not rendered_prefix:
                    continue

                is_multilevel = bool(DOCX_MULTILEVEL_PREFIX_RE.match(rendered_prefix))
                if is_multilevel and rendered_prefix.endswith("."):
                    rendered_prefix = rendered_prefix[:-1]

                norm_text = _normalize_docx_match_text(para_text)
                if not norm_text:
                    continue

                entries.append(
                    {
                        "prefix": rendered_prefix,
                        "ilvl": ilvl,
                        "is_multilevel": is_multilevel,
                        "norm_text": norm_text,
                    }
                )

            return entries
    except Exception:
        return []


def restore_docx_outline_numbering(text_content: str, outline_entries: list[dict[str, object]]) -> str:
    if not text_content or not outline_entries:
        return text_content or ""

    out_lines: list[str] = []
    in_fence = False
    fence_char = ""
    fence_len = 0
    entry_cursor = 0
    prev_was_multilevel = False

    for raw_line in text_content.splitlines():
        stripped = raw_line.strip()
        fence_match = FENCE_LINE_RE.match(stripped)
        if fence_match:
            marker = fence_match.group(1)
            if not in_fence:
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
            elif marker[0] == fence_char and len(marker) >= fence_len and stripped == marker:
                in_fence = False
                fence_char = ""
                fence_len = 0
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        if in_fence or not stripped or stripped.startswith(("#", "|", ">", "<!--")):
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        list_match = DOCX_LIST_ITEM_RE.match(raw_line)
        if not list_match:
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        body = list_match.group("body").strip()
        norm_body = _normalize_docx_match_text(body)
        if not norm_body:
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        matched_idx: int | None = None
        search_limit = min(len(outline_entries), entry_cursor + 30)
        for idx in range(entry_cursor, search_limit):
            candidate_norm = str(outline_entries[idx]["norm_text"])
            if candidate_norm == norm_body:
                matched_idx = idx
                break
            if len(norm_body) >= 16 and (
                candidate_norm.startswith(norm_body) or norm_body.startswith(candidate_norm)
            ):
                matched_idx = idx
                break

        if matched_idx is None:
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        entry = outline_entries[matched_idx]
        entry_cursor = matched_idx + 1
        prefix = str(entry["prefix"])
        is_multilevel = bool(entry["is_multilevel"])

        # Avoid double-prefixing if the body already starts with this outline prefix
        if re.match(rf"^(?:\*\*|__)?{re.escape(prefix)}\.?(?:\*\*|__)?\s+", body):
            out_lines.append(raw_line)
            prev_was_multilevel = False
            continue

        if is_multilevel:
            if prev_was_multilevel and out_lines and out_lines[-1].strip():
                out_lines.append("")
            out_lines.append(f"{prefix} {body}")
            prev_was_multilevel = True
        else:
            marker_prefix = prefix if prefix.endswith((".", ")")) else f"{prefix}."
            out_lines.append(f"{marker_prefix} {body}")
            prev_was_multilevel = False

    result = "\n".join(out_lines)
    if text_content.endswith("\n") and not result.endswith("\n"):
        result += "\n"
    return result


def clean_docx_markdown(text_content: str, file_path: str | None = None) -> str:
    if not text_content:
        return text_content or ""

    cleaned = replace_docx_base64_images(text_content)
    if file_path:
        outline_entries = extract_docx_outline_entries(file_path)
        if outline_entries:
            cleaned = restore_docx_outline_numbering(cleaned, outline_entries)

    # Tidy excessive blank lines outside fenced code blocks while preserving all table rows and cells
    tidy_parts: list[str] = []
    for is_fence, chunk in _split_fenced_segments(cleaned):
        if is_fence:
            tidy_parts.append(chunk)
        else:
            tidy_parts.append(re.sub(r"\n{3,}", "\n\n", chunk))
    return "".join(tidy_parts)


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


def _dedupe_dirs(dirs: list[str]) -> list[str]:
    seen: set[str] = set()
    unique: list[str] = []
    for raw in dirs:
        cleaned = (raw or "").strip()
        if not cleaned:
            continue
        norm = os.path.normpath(cleaned)
        key = norm.lower() if os.name == "nt" else norm
        if key not in seen:
            seen.add(key)
            unique.append(norm)
    return unique


def _msix_virtualized_tessdata_dirs() -> list[str]:
    if os.name != "nt":
        return []
    user_profile = env("USERPROFILE") or os.path.expanduser("~")
    packages_root = os.path.join(user_profile, "AppData", "Local", "Packages")
    if not os.path.isdir(packages_root):
        return []
    matches: list[str] = []
    try:
        for entry in os.listdir(packages_root):
            if entry.startswith("NeoSparkX.Markitdowndesktop_"):
                matches.append(os.path.join(packages_root, entry, "LocalCache", "Local", "MarkItDown", "tessdata"))
                matches.append(os.path.join(packages_root, entry, "LocalCache", "Roaming", "markitdown", "tessdata"))
    except OSError:
        pass
    return matches


def get_user_tessdata_dir() -> str | None:
    configured = env("MARKITDOWN_USER_TESSDATA_DIR")
    if configured:
        return configured
    local_app_data = env("LOCALAPPDATA")
    if local_app_data:
        return os.path.join(local_app_data, "MarkItDown", "tessdata")
    return None


def get_user_tessdata_dirs() -> list[str]:
    dirs: list[str] = []
    multi = env("MARKITDOWN_USER_TESSDATA_DIRS")
    if multi:
        dirs.extend(part for part in multi.split(os.pathsep) if part.strip())
    single = get_user_tessdata_dir()
    if single:
        dirs.append(single)
    user_profile = env("USERPROFILE") or os.path.expanduser("~")
    if os.name == "nt" and user_profile:
        dirs.append(os.path.join(user_profile, "AppData", "Local", "MarkItDown", "tessdata"))
    local_app_data = env("LOCALAPPDATA")
    if local_app_data:
        dirs.append(os.path.join(local_app_data, "MarkItDown", "tessdata"))
    dirs.extend(_msix_virtualized_tessdata_dirs())
    return _dedupe_dirs(dirs)


def get_bundled_tessdata_dir() -> str | None:
    return env("MARKITDOWN_BUNDLED_TESSDATA_DIR") or env("TESSDATA_PREFIX")


def resolve_tessdata_dir(language: str) -> str | None:
    requested_langs = [part.strip() for part in language.split("+") if part.strip()]
    if not requested_langs:
        return None

    user_dirs = get_user_tessdata_dirs()
    bundled_dir = get_bundled_tessdata_dir()
    all_dirs = _dedupe_dirs([*user_dirs, *([bundled_dir] if bundled_dir else [])])
    explicit_user_dir = env("MARKITDOWN_USER_TESSDATA_DIR") or env("MARKITDOWN_USER_TESSDATA_DIRS")

    existing_dirs = [d for d in all_dirs if os.path.isdir(d)]
    if not explicit_user_dir and not existing_dirs:
        return None

    def find_pack(code: str) -> str | None:
        for directory in all_dirs:
            candidate = os.path.join(directory, f"{code}.traineddata")
            if os.path.isfile(candidate):
                return candidate
        return None

    def has_pack(directory: str | None, code: str) -> bool:
        return bool(directory and os.path.isfile(os.path.join(directory, f"{code}.traineddata")))

    missing = [code for code in requested_langs if find_pack(code) is None]
    if missing:
        target_dir = get_user_tessdata_dir() or r"%LOCALAPPDATA%\MarkItDown\tessdata"
        raise RuntimeError(
            f"OCR language pack(s) not installed: {', '.join(missing)}. "
            f"Use the 'Import .traineddata' button, download {', '.join(f'{c}.traineddata' for c in missing)} "
            f"from tessdata_fast into '{target_dir}', or switch the OCR language back to English (eng)."
        )

    # Prefer a single directory that already holds every requested language (zero copying).
    for directory in all_dirs:
        if all(has_pack(directory, code) for code in requested_langs):
            return directory

    # Combined multi-language OCR (e.g. eng+spa) spanning read-only bundled + user directories:
    # stage the required files into a writable directory so Tesseract's single --tessdata-dir sees all.
    stage_dir = get_user_tessdata_dir() or os.path.join(tempfile.gettempdir(), "MarkItDown-tessdata-merged")
    try:
        os.makedirs(stage_dir, exist_ok=True)
    except OSError:
        stage_dir = os.path.join(tempfile.gettempdir(), "MarkItDown-tessdata-merged")
        os.makedirs(stage_dir, exist_ok=True)

    for code in requested_langs:
        dst_pack = os.path.join(stage_dir, f"{code}.traineddata")
        if os.path.isfile(dst_pack):
            continue
        src_pack = find_pack(code)
        if src_pack and os.path.normcase(src_pack) != os.path.normcase(dst_pack):
            try:
                shutil.copy2(src_pack, dst_pack)
            except OSError:
                stage_dir = os.path.join(tempfile.gettempdir(), "MarkItDown-tessdata-merged")
                os.makedirs(stage_dir, exist_ok=True)
                shutil.copy2(src_pack, os.path.join(stage_dir, f"{code}.traineddata"))

    # Copy osd.traineddata alongside merged packs if present and missing.
    if bundled_dir:
        osd_src = os.path.join(bundled_dir, "osd.traineddata")
        osd_dst = os.path.join(stage_dir, "osd.traineddata")
        if os.path.isfile(osd_src) and not os.path.isfile(osd_dst):
            try:
                shutil.copy2(osd_src, osd_dst)
            except OSError:
                pass

    return stage_dir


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

    if is_docx_file(file_path):
        text_content = clean_docx_markdown(text_content, file_path)

    if is_audio_file(file_path):
        text_content = prepend_audio_metadata_if_missing(text_content, file_path)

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
