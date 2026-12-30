import json
import os
import subprocess
import sys
import tempfile
import types
import unittest
from unittest import mock
import zipfile
from pathlib import Path

PYTHON_DIR = Path(__file__).resolve().parent
if str(PYTHON_DIR) not in sys.path:
    sys.path.insert(0, str(PYTHON_DIR))

if "markitdown" not in sys.modules:
    stub_module = types.ModuleType("markitdown")

    class _StubMarkItDown:
        def __init__(self, *args, **kwargs):
            pass

        def convert_local(self, file_path):
            raise RuntimeError("Stub MarkItDown should be patched in tests")

    stub_module.MarkItDown = _StubMarkItDown
    sys.modules["markitdown"] = stub_module

import markitdown_worker  # noqa: E402


W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def build_synthetic_docx(target_path: Path, document_xml: str, numbering_xml: str | None = None, styles_xml: str | None = None) -> Path:
    with zipfile.ZipFile(target_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("word/document.xml", document_xml)
        if numbering_xml is not None:
            zf.writestr("word/numbering.xml", numbering_xml)
        if styles_xml is not None:
            zf.writestr("word/styles.xml", styles_xml)
    return target_path


class TestDocxFidelityCleanup(unittest.TestCase):
    def test_is_docx_file(self):
        self.assertTrue(markitdown_worker.is_docx_file("spec.docx"))
        self.assertTrue(markitdown_worker.is_docx_file(r"C:\docs\REPORT.DOCX"))
        self.assertFalse(markitdown_worker.is_docx_file("legacy.doc"))
        self.assertFalse(markitdown_worker.is_docx_file("report.pdf"))
        self.assertFalse(markitdown_worker.is_docx_file("notes.md"))

    def test_replace_docx_base64_images_placeholders_and_fences(self):
        raw = "\n".join(
            [
                "# Hardware Spec",
                "",
                "![System *Block* Diagram](data:image/png;base64...)",
                "",
                "![](data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD)",
                "",
                "![Connector Pinout](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)",
                "",
                "![External](https://markitdown.neosparkx.com/example.png)",
                "![Relative](./assets/figure.png)",
                "",
                "```markdown",
                "![Example in code](data:image/png;base64...)",
                "```",
                "",
                "![](data:image/x-emf;base64...)",
            ]
        )

        cleaned = markitdown_worker.replace_docx_base64_images(raw)
        self.assertIn("*[Embedded Image #1 (PNG): System Block Diagram]*", cleaned)
        self.assertIn("*[Embedded Image #2 (JPEG) omitted from text-only Markdown]*", cleaned)
        self.assertIn("*[Embedded Image #3 (SVG): Connector Pinout]*", cleaned)
        self.assertIn("![External](https://markitdown.neosparkx.com/example.png)", cleaned)
        self.assertIn("![Relative](./assets/figure.png)", cleaned)
        self.assertIn("![Example in code](data:image/png;base64...)", cleaned)
        self.assertIn("*[Embedded Image #4 (EMF) omitted from text-only Markdown]*", cleaned)
        self.assertNotIn("data:image/jpeg;base64", cleaned)
        self.assertNotIn("data:image/x-emf;base64", cleaned)

    def test_clean_docx_markdown_restores_multilevel_ooxml_numbering_and_preserves_tables(self):
        numbering_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<w:numbering xmlns:w="{W_NS}">
  <w:abstractNum w:abstractNumId="1">
    <w:lvl w:ilvl="0">
      <w:start w:val="8"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1."/>
    </w:lvl>
    <w:lvl w:ilvl="1">
      <w:start w:val="1"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1.%2"/>
    </w:lvl>
    <w:lvl w:ilvl="2">
      <w:start w:val="1"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1.%2.%3."/>
    </w:lvl>
  </w:abstractNum>
  <w:num w:numId="10">
    <w:abstractNumId w:val="1"/>
  </w:num>
</w:numbering>"""

        document_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="{W_NS}">
  <w:body>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Electrical Requirements</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Input voltage tolerance</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Surge protection</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Mechanical Requirements</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Enclosure dimensions</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="2"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Mounting bracket clearance</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Environmental Testing</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="10"/></w:numPr></w:pPr>
      <w:r><w:t>Thermal cycling</w:t></w:r>
    </w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Wide Table Cell</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>"""

        raw_markdown = "\n".join(
            [
                "# Electrical Requirements",
                "",
                "* 1. Input voltage tolerance",
                "* 1. Surge protection",
                "",
                "![](data:image/png;base64...)",
                "",
                "# Mechanical Requirements",
                "",
                "1. Enclosure dimensions",
                "1. Mounting bracket clearance",
                "",
                "```txt",
                "* 1. Input voltage tolerance",
                "```",
                "",
                "# Environmental Testing",
                "",
                "* 1. Thermal cycling",
                "",
                "| Col A |  | Col C |  | Col E |",
                "| --- | --- | --- | --- | --- |",
                "| 10V |  | Pass |  | Note |",
            ]
        )

        with tempfile.TemporaryDirectory() as tmpdir:
            docx_path = build_synthetic_docx(
                Path(tmpdir) / "engineering_spec.docx",
                document_xml,
                numbering_xml,
            )
            cleaned = markitdown_worker.clean_docx_markdown(raw_markdown, str(docx_path))

        # Headings and fenced code blocks remain untouched
        self.assertIn("# Electrical Requirements", cleaned)
        self.assertIn("# Mechanical Requirements", cleaned)
        self.assertIn("# Environmental Testing", cleaned)
        self.assertIn("```txt\n* 1. Input voltage tolerance\n```", cleaned)

        # Multi-level outline numbers restored cleanly
        self.assertIn("8.1 Input voltage tolerance", cleaned)
        self.assertIn("8.2 Surge protection", cleaned)
        self.assertIn("9.1 Enclosure dimensions", cleaned)
        self.assertIn("9.1.1 Mounting bracket clearance", cleaned)
        self.assertIn("10.1 Thermal cycling", cleaned)

        # Base64 blob replaced with traceable placeholder
        self.assertIn("*[Embedded Image #1 (PNG) omitted from text-only Markdown]*", cleaned)
        self.assertNotIn("data:image/png;base64", cleaned)

        # Wide sparse table preserved completely intact
        self.assertIn("| Col A |  | Col C |  | Col E |", cleaned)
        self.assertIn("| 10V |  | Pass |  | Note |", cleaned)

    def test_style_inherited_numbering_and_start_override(self):
        numbering_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<w:numbering xmlns:w="{W_NS}">
  <w:abstractNum w:abstractNumId="2">
    <w:lvl w:ilvl="0">
      <w:start w:val="1"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1."/>
    </w:lvl>
    <w:lvl w:ilvl="1">
      <w:start w:val="1"/>
      <w:numFmt w:val="decimal"/>
      <w:lvlText w:val="%1.%2"/>
    </w:lvl>
  </w:abstractNum>
  <w:num w:numId="20">
    <w:abstractNumId w:val="2"/>
    <w:lvlOverride w:ilvl="0">
      <w:startOverride w:val="4"/>
    </w:lvlOverride>
  </w:num>
</w:numbering>"""

        styles_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<w:styles xmlns:w="{W_NS}">
  <w:style w:type="paragraph" w:styleId="SpecListBase">
    <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="20"/></w:numPr></w:pPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="SpecSubItem">
    <w:basedOn w:val="SpecListBase"/>
    <w:pPr><w:numPr><w:ilvl w:val="1"/></w:numPr></w:pPr>
  </w:style>
</w:styles>"""

        document_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="{W_NS}">
  <w:body>
    <w:p>
      <w:pPr><w:pStyle w:val="SpecListBase"/></w:pPr>
      <w:r><w:t>Safety Controls</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="SpecSubItem"/></w:pPr>
      <w:r><w:t>Emergency shutoff valve</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="SpecSubItem"/></w:pPr>
      <w:r><w:t>Pressure relief interlock</w:t></w:r>
    </w:p>
  </w:body>
</w:document>"""

        raw_md = "\n".join(
            [
                "## Safety Controls",
                "",
                "* 1. Emergency shutoff valve",
                "* 1. Pressure relief interlock",
            ]
        )

        with tempfile.TemporaryDirectory() as tmpdir:
            docx_path = build_synthetic_docx(
                Path(tmpdir) / "styled_spec.docx",
                document_xml,
                numbering_xml,
                styles_xml,
            )
            cleaned = markitdown_worker.clean_docx_markdown(raw_md, str(docx_path))

        self.assertIn("## Safety Controls", cleaned)
        self.assertIn("4.1 Emergency shutoff valve", cleaned)
        self.assertIn("4.2 Pressure relief interlock", cleaned)

    def test_safe_fallback_on_malformed_or_plain_docx(self):
        raw_md = "![Diagram](data:image/png;base64...)\n\n* 1. Keep intact without numbering xml"

        with tempfile.TemporaryDirectory() as tmpdir:
            # Corrupt non-zip file
            bad_path = Path(tmpdir) / "corrupt.docx"
            bad_path.write_bytes(b"not a zip archive")
            cleaned_corrupt = markitdown_worker.clean_docx_markdown(raw_md, str(bad_path))
            self.assertIn("*[Embedded Image #1 (PNG): Diagram]*", cleaned_corrupt)
            self.assertIn("* 1. Keep intact without numbering xml", cleaned_corrupt)

            # Plain docx without numbering.xml
            plain_path = build_synthetic_docx(
                Path(tmpdir) / "plain.docx",
                f'<w:document xmlns:w="{W_NS}"><w:body><w:p><w:r><w:t>Plain</w:t></w:r></w:p></w:body></w:document>',
                numbering_xml=None,
            )
            cleaned_plain = markitdown_worker.clean_docx_markdown(raw_md, str(plain_path))
            self.assertIn("*[Embedded Image #1 (PNG): Diagram]*", cleaned_plain)
            self.assertIn("* 1. Keep intact without numbering xml", cleaned_plain)

            # Nonexistent file path
            missing_path = os.path.join(tmpdir, "does_not_exist.docx")
            cleaned_missing = markitdown_worker.clean_docx_markdown(raw_md, missing_path)
            self.assertIn("*[Embedded Image #1 (PNG): Diagram]*", cleaned_missing)

    def test_convert_with_markitdown_applies_docx_postprocessor_only_to_docx(self):
        sample_md = "![Logo](data:image/png;base64...)"

        class _FakeResult:
            text_content = sample_md

        class _FakeConverter:
            def __init__(self, enable_plugins=True):
                pass

            def convert_local(self, file_path):
                return _FakeResult()

        original = markitdown_worker.MarkItDown
        markitdown_worker.MarkItDown = _FakeConverter
        try:
            with tempfile.TemporaryDirectory() as tmpdir:
                docx_file = Path(tmpdir) / "test.docx"
                docx_file.write_bytes(b"placeholder")
                html_file = Path(tmpdir) / "test.html"
                html_file.write_text("<p>hi</p>", encoding="utf-8")

                docx_out = markitdown_worker.convert_with_markitdown(str(docx_file))
                html_out = markitdown_worker.convert_with_markitdown(str(html_file))

                self.assertEqual(
                    docx_out["markdown"],
                    "*[Embedded Image #1 (PNG): Logo]*",
                )
                self.assertEqual(html_out["markdown"], sample_md)
        finally:
            markitdown_worker.MarkItDown = original


class TestAudioMetadataFfprobeFallback(unittest.TestCase):
    def test_is_audio_file_case_insensitive(self):
        for path in ("clip.mp3", "VOICE.WAV", r"C:\audio\Podcast.M4A", "sample.Mp3"):
            self.assertTrue(markitdown_worker.is_audio_file(path), f"Expected audio: {path}")
        for path in ("document.pdf", "slides.pptx", "notes.txt", "video.mp4", "audio.ogg", "noext"):
            self.assertFalse(markitdown_worker.is_audio_file(path), f"Expected non-audio: {path}")

    def test_extract_audio_metadata_ffprobe_parses_tags_and_stream_info_with_utf8(self):
        payload = {
            "format": {
                "duration": "125.4",
                "bit_rate": "192000",
                "tags": {
                    "TITLE": "Canción de Prueba: Introducción",
                    "artist": "José Núñez & María",
                    "Album": "Grabaciones Técnicas 2026",
                    "album_artist": "Equipo Español",
                    "DATE": "2026",
                    "genre": "Podcast",
                    "track": "3/10",
                    "COMMENT": "Audio con acentos: áéíóú ñ ü\nSegunda línea",
                },
            },
            "streams": [
                {"codec_type": "video", "codec_name": "mjpeg"},
                {
                    "codec_type": "audio",
                    "codec_name": "mp3",
                    "sample_rate": "44100",
                    "channels": 2,
                    "channel_layout": "stereo",
                    "bit_rate": "192400",
                    "tags": {
                        "title": "Duplicate Stream Title Should Not Override Format Tag",
                    },
                },
            ],
        }
        fake_proc = subprocess.CompletedProcess(
            args=["ffprobe"],
            returncode=0,
            stdout=json.dumps(payload, ensure_ascii=False),
            stderr="",
        )

        with mock.patch.object(markitdown_worker.shutil, "which", return_value="ffprobe"), \
             mock.patch.object(markitdown_worker.subprocess, "run", return_value=fake_proc) as run_mock:
            meta = markitdown_worker.extract_audio_metadata_ffprobe("entrevista.mp3")

        run_mock.assert_called_once()
        cmd = run_mock.call_args.args[0]
        self.assertEqual(
            cmd,
            [
                "ffprobe",
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_format",
                "-show_streams",
                "entrevista.mp3",
            ],
        )
        self.assertEqual(meta["Title"], "Canción de Prueba: Introducción")
        self.assertEqual(meta["Artist"], "José Núñez & María")
        self.assertEqual(meta["Album"], "Grabaciones Técnicas 2026")
        self.assertEqual(meta["Album Artist"], "Equipo Español")
        self.assertEqual(meta["Date"], "2026")
        self.assertEqual(meta["Genre"], "Podcast")
        self.assertEqual(meta["Track"], "3/10")
        self.assertEqual(meta["Comment"], "Audio con acentos: áéíóú ñ ü Segunda línea")
        self.assertEqual(meta["Duration"], "02:05")
        self.assertEqual(meta["Codec"], "MP3")
        self.assertEqual(meta["Sample Rate"], "44100 Hz")
        self.assertEqual(meta["Channels"], "2 (stereo)")
        self.assertEqual(meta["Bitrate"], "192 kbps")
        for val in meta.values():
            self.assertNotIn("\u2014", val)

    def test_extract_audio_metadata_ffprobe_degrades_gracefully(self):
        # Missing ffprobe binary
        with mock.patch.object(markitdown_worker.shutil, "which", return_value=None):
            self.assertEqual(markitdown_worker.extract_audio_metadata_ffprobe("clip.wav"), {})

        # Malformed JSON output
        bad_json_proc = subprocess.CompletedProcess(args=["ffprobe"], returncode=0, stdout="{not-json", stderr="")
        with mock.patch.object(markitdown_worker.shutil, "which", return_value="ffprobe"), \
             mock.patch.object(markitdown_worker.subprocess, "run", return_value=bad_json_proc):
            self.assertEqual(markitdown_worker.extract_audio_metadata_ffprobe("clip.m4a"), {})

        # Non-zero exit code
        err_proc = subprocess.CompletedProcess(args=["ffprobe"], returncode=1, stdout="", stderr="error")
        with mock.patch.object(markitdown_worker.shutil, "which", return_value="ffprobe"), \
             mock.patch.object(markitdown_worker.subprocess, "run", return_value=err_proc):
            self.assertEqual(markitdown_worker.extract_audio_metadata_ffprobe("clip.mp3"), {})

        # TimeoutExpired exception
        with mock.patch.object(markitdown_worker.shutil, "which", return_value="ffprobe"), \
             mock.patch.object(
                 markitdown_worker.subprocess,
                 "run",
                 side_effect=subprocess.TimeoutExpired(cmd="ffprobe", timeout=15),
             ):
            self.assertEqual(markitdown_worker.extract_audio_metadata_ffprobe("clip.mp3"), {})

    def test_prepend_audio_metadata_if_missing_preserves_transcript_and_skips_duplicates(self):
        sample_meta = {
            "Title": "Nota de Voz",
            "Artist": "Ana Gómez",
            "Duration": "01:02:05",
            "Codec": "AAC",
            "Sample Rate": "48000 Hz",
            "Channels": "1 (mono)",
            "Bitrate": "128 kbps",
        }
        transcript_only = "### Audio Transcript\n\nHola mundo. Esta es la transcripción completa.\n"

        with mock.patch.object(markitdown_worker, "extract_audio_metadata_ffprobe", return_value=sample_meta) as meta_mock:
            merged = markitdown_worker.prepend_audio_metadata_if_missing(transcript_only, "nota.m4a")
            meta_mock.assert_called_once_with("nota.m4a")

        self.assertTrue(merged.startswith("## Audio Metadata\n\n"))
        self.assertIn("- **Title:** Nota de Voz", merged)
        self.assertIn("- **Artist:** Ana Gómez", merged)
        self.assertIn("- **Duration:** 01:02:05", merged)
        self.assertIn("- **Codec:** AAC", merged)
        self.assertIn("- **Sample Rate:** 48000 Hz", merged)
        self.assertIn("- **Channels:** 1 (mono)", merged)
        self.assertIn("- **Bitrate:** 128 kbps", merged)
        self.assertTrue(merged.endswith(transcript_only))
        self.assertNotIn("\u2014", merged)

        # Empty upstream output still receives metadata block cleanly
        with mock.patch.object(markitdown_worker, "extract_audio_metadata_ffprobe", return_value=sample_meta):
            meta_only = markitdown_worker.prepend_audio_metadata_if_missing("", "empty.wav")
        self.assertTrue(meta_only.startswith("## Audio Metadata\n\n"))
        self.assertIn("- **Title:** Nota de Voz", meta_only)

        # Existing upstream metadata headers must not be duplicated
        already_tagged = "Title: Existing Title\nArtist: Existing Artist\n\n### Audio Transcript\n\nHello.\n"
        with mock.patch.object(markitdown_worker, "extract_audio_metadata_ffprobe", return_value=sample_meta) as skip_mock:
            unchanged = markitdown_worker.prepend_audio_metadata_if_missing(already_tagged, "tagged.mp3")
            skip_mock.assert_not_called()
        self.assertEqual(unchanged, already_tagged)

        # Non-audio file is returned untouched without calling ffprobe
        with mock.patch.object(markitdown_worker, "extract_audio_metadata_ffprobe", return_value=sample_meta) as non_audio_mock:
            self.assertEqual(markitdown_worker.prepend_audio_metadata_if_missing("Plain text", "doc.txt"), "Plain text")
            non_audio_mock.assert_not_called()

    def test_convert_with_markitdown_invokes_audio_metadata_fallback(self):
        class _FakeResult:
            text_content = "### Audio Transcript\n\nMeeting notes."

        class _FakeConverter:
            def __init__(self, enable_plugins=True):
                pass

            def convert_local(self, file_path):
                return _FakeResult()

        sample_meta = {"Title": "Standup", "Duration": "00:45", "Codec": "MP3"}
        original = markitdown_worker.MarkItDown
        markitdown_worker.MarkItDown = _FakeConverter
        try:
            with tempfile.TemporaryDirectory() as tmpdir:
                mp3_file = Path(tmpdir) / "standup.mp3"
                mp3_file.write_bytes(b"fake-mp3")
                with mock.patch.object(markitdown_worker, "extract_audio_metadata_ffprobe", return_value=sample_meta):
                    out = markitdown_worker.convert_with_markitdown(str(mp3_file))

                self.assertIn("## Audio Metadata", out["markdown"])
                self.assertIn("- **Title:** Standup", out["markdown"])
                self.assertIn("### Audio Transcript\n\nMeeting notes.", out["markdown"])
        finally:
            markitdown_worker.MarkItDown = original


class TestMsixTessdataResolution(unittest.TestCase):
    def test_resolves_unvirtualized_user_profile_tessdata_dir(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            profile_dir = Path(tmpdir) / "User"
            real_tessdata = profile_dir / "AppData" / "Local" / "MarkItDown" / "tessdata"
            real_tessdata.mkdir(parents=True)
            (real_tessdata / "spa.traineddata").write_bytes(b"x" * 2048)

            empty_user_data = Path(tmpdir) / "userData" / "tessdata"
            empty_user_data.mkdir(parents=True)

            env_patch = {
                "USERPROFILE": str(profile_dir),
                "LOCALAPPDATA": str(profile_dir / "AppData" / "Local"),
                "MARKITDOWN_USER_TESSDATA_DIR": str(empty_user_data),
                "MARKITDOWN_BUNDLED_TESSDATA_DIR": str(Path(tmpdir) / "bundled"),
            }
            with mock.patch.dict(os.environ, env_patch, clear=False):
                os.environ.pop("MARKITDOWN_USER_TESSDATA_DIRS", None)
                resolved = markitdown_worker.resolve_tessdata_dir("spa")
            self.assertEqual(os.path.normcase(resolved), os.path.normcase(str(real_tessdata)))

    def test_resolves_msix_localcache_tessdata_dir(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            profile_dir = Path(tmpdir) / "User"
            msix_tessdata = (
                profile_dir
                / "AppData"
                / "Local"
                / "Packages"
                / "NeoSparkX.Markitdowndesktop_35ptbac4rf4r8"
                / "LocalCache"
                / "Local"
                / "MarkItDown"
                / "tessdata"
            )
            msix_tessdata.mkdir(parents=True)
            (msix_tessdata / "spa.traineddata").write_bytes(b"y" * 2048)

            env_patch = {
                "USERPROFILE": str(profile_dir),
                "LOCALAPPDATA": str(profile_dir / "AppData" / "Local"),
                "MARKITDOWN_USER_TESSDATA_DIR": str(Path(tmpdir) / "emptyUser"),
                "MARKITDOWN_BUNDLED_TESSDATA_DIR": str(Path(tmpdir) / "emptyBundled"),
            }
            with mock.patch.dict(os.environ, env_patch, clear=False):
                os.environ.pop("MARKITDOWN_USER_TESSDATA_DIRS", None)
                resolved = markitdown_worker.resolve_tessdata_dir("spa")
            self.assertEqual(os.path.normcase(resolved), os.path.normcase(str(msix_tessdata)))

    def test_merges_eng_plus_spa_across_bundled_and_user_dirs(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            bundled = Path(tmpdir) / "bundled"
            bundled.mkdir()
            (bundled / "eng.traineddata").write_bytes(b"e" * 2048)
            (bundled / "osd.traineddata").write_bytes(b"o" * 1024)

            user_pack_dir = Path(tmpdir) / "userReal"
            user_pack_dir.mkdir()
            (user_pack_dir / "spa.traineddata").write_bytes(b"s" * 2048)

            stage_dir = Path(tmpdir) / "stage"
            env_patch = {
                "MARKITDOWN_USER_TESSDATA_DIR": str(stage_dir),
                "MARKITDOWN_USER_TESSDATA_DIRS": os.pathsep.join([str(stage_dir), str(user_pack_dir)]),
                "MARKITDOWN_BUNDLED_TESSDATA_DIR": str(bundled),
            }
            with mock.patch.dict(os.environ, env_patch, clear=False):
                resolved = markitdown_worker.resolve_tessdata_dir("eng+spa")
            self.assertEqual(os.path.normcase(resolved), os.path.normcase(str(stage_dir)))
            self.assertTrue((stage_dir / "eng.traineddata").is_file())
            self.assertTrue((stage_dir / "spa.traineddata").is_file())
            self.assertTrue((stage_dir / "osd.traineddata").is_file())


if __name__ == "__main__":
    unittest.main()
