import os
import sys
import tempfile
import types
import unittest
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


if __name__ == "__main__":
    unittest.main()
