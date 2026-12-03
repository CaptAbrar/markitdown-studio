export const SITE_URL = 'https://markitdown.neosparkx.com'
export const SITE_NAME = 'MarkItDown'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`
export const DEFAULT_OG_IMAGE_ALT =
  'MarkItDown — Privacy-first document to Markdown converter for PDF, DOCX, PPTX, XLSX, EPUB, OCR, and AI chats'
export const INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
export const NOINDEX_ROBOTS = 'noindex, nofollow'

export const EXTENSION_LINKS = {
  chrome:
    'https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp',
  firefox: 'https://addons.mozilla.org/en-US/firefox/addon/markitdown/',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh',
  microsoftStore: 'https://apps.microsoft.com/detail/9MZ9NJWT1H7F',
  microsoftStoreDeepLink: 'ms-windows-store://pdp/?productid=9MZ9NJWT1H7F',
  windowsInstaller:
    'https://pub-743250f1de4e4e668d9799b3c3cb9334.r2.dev/MarkItDown%20Setup%201.1.1.exe',
}

export function isWindowsClient() {
  if (typeof navigator === 'undefined') return false
  const platform = navigator.userAgentData?.platform || navigator.platform || ''
  const ua = navigator.userAgent || ''
  return /win/i.test(platform) || /windows/i.test(ua)
}

export function openMicrosoftStore(event) {
  if (!event || event.defaultPrevented) return
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return
  }
  if (!isWindowsClient() || typeof window === 'undefined') return
  event.preventDefault()
  window.location.href = EXTENSION_LINKS.microsoftStoreDeepLink
}

export const EXTENSION_REVIEW_LINKS = {
  chrome: `${EXTENSION_LINKS.chrome}/reviews`,
  firefox: `${EXTENSION_LINKS.firefox}reviews/`,
  edge: EXTENSION_LINKS.edge,
}

export const FORMAT_PAGES = {
  '/pdf-to-markdown': {
    slug: '/pdf-to-markdown',
    shortLabel: 'PDF to Markdown',
    badge: 'PDF_CONVERTER',
    formatName: 'PDF',
    accept: '.pdf',
    title: 'PDF to Markdown Converter Online — 100% Local & Private',
    description:
      'Convert PDF files to clean, structured Markdown directly in your browser. Zero uploads, automatic table detection, page separators, and ready for ChatGPT, Claude, and RAG.',
    keywords:
      'pdf to markdown, convert pdf to markdown online, private pdf to markdown, pdf to markdown for chatgpt, pdf to markdown for claude, browser pdf converter, markitdown pdf',
    h1: 'Free PDF to Markdown Converter (100% Browser-Local)',
    subtitle:
      'Extract clean headings, paragraphs, and aligned Markdown tables from PDFs right inside your browser tab. Your PDFs never touch an external server.',
    engineDetail:
      'Powered by PDF.js (pdfjs-dist) running inside your browser memory. Our parser evaluates Y-coordinate text geometry to group rows and columns into GitHub Flavored Markdown tables, inserts clean page break markers (<!-- Page N -->), and merges broken partial-numbering lines.',
    tokenWhy:
      'Uploading raw PDFs directly to ChatGPT or Claude forces their backend to parse binary layout streams, fonts, and repeated headers, burning through context limits fast. Converting to clean Markdown first strips formatting noise and lets you paste or prompt up to 14x longer.',
    sampleInputName: 'Q3_Board_Report.pdf (1.8 MB)',
    sampleMarkdown: `# Q3_Board_Report

<!-- Page 1 -->

| Metric | Q2 2026 | Q3 2026 | Change |
| --- | --- | --- | --- |
| Active Users | 18,400 | 27,950 | +51.9% |
| Avg Token Savings | 88% | 93% | +5 pts |
| Cloud Uploads | 0 | 0 | Local-only |

---

<!-- Page 2 -->

Key takeaways for engineering and product teams:
- Client-side parsing removes upload latency and compliance review blockers.
- Tabular sections remain aligned for LLM reasoning and RAG chunking.`,
    highlights: [
      {
        title: 'Coordinate-Based Table Detection',
        body: 'Groups PDF text runs by vertical coordinates so multi-column tables become clean pipe-delimited Markdown tables instead of scrambled single-column lines.',
      },
      {
        title: 'Zero File Uploads',
        body: 'Contracts, financial reports, and internal PDFs stay strictly in your browser ArrayBuffer. No server ever sees your document.',
      },
      {
        title: 'Partial-Numbering Cleanup',
        body: 'Automatically stitches split numbered headings and list markers that standard copy-paste breaks across lines.',
      },
      {
        title: 'Need OCR for Scanned PDFs?',
        body: 'Text-based PDFs convert instantly in the browser. For scanned image-only PDFs or standalone images, use our Windows Desktop app with bundled local Tesseract OCR.',
      },
    ],
    steps: [
      {
        name: 'Drop your PDF file',
        text: 'Drag a PDF up to 16 MB into the local drop zone above or select it from your device.',
      },
      {
        name: 'Convert locally in your browser',
        text: 'Click Convert to Markdown. PDF.js extracts text, tables, and page boundaries offline in milliseconds.',
      },
      {
        name: 'Copy, download, or send to your LLM',
        text: 'Copy the Markdown, download a .md file, or open it straight into ChatGPT, Claude, Gemini, DeepSeek, or Grok.',
      },
    ],
    desktopNote:
      'Converting scanned PDFs or image pages? MarkItDown for Windows bundles Microsoft MarkItDown and local Tesseract OCR with zero Python setup.',
    faqs: [
      {
        q: 'Are my PDF files uploaded to a server during conversion?',
        a: 'No. Every byte of your PDF is parsed locally inside your browser using PDF.js. Source files are never transmitted to or stored on MarkItDown servers.',
      },
      {
        q: 'How does MarkItDown handle tables inside PDFs?',
        a: 'Our browser parser groups text strings by Y-coordinate row alignment and detects multi-column layouts, outputting standard GitHub Flavored Markdown tables.',
      },
      {
        q: 'Can this tool convert scanned image-only PDFs?',
        a: 'Browser conversion works on text-layer PDFs. For scanned documents or images without embedded text, download MarkItDown for Windows, which bundles free offline Tesseract OCR.',
      },
      {
        q: 'Why convert a PDF to Markdown before using ChatGPT or Claude?',
        a: 'Clean Markdown removes PDF layout clutter, improves table comprehension in LLMs, reduces context window waste, and produces copy-ready chunks for RAG pipelines.',
      },
    ],
  },
  '/docx-to-markdown': {
    slug: '/docx-to-markdown',
    shortLabel: 'DOCX to Markdown',
    badge: 'WORD_CONVERTER',
    formatName: 'DOCX',
    accept: '.docx',
    title: 'Word (DOCX) to Markdown Converter Online — Clean LLM Output',
    description:
      'Convert Microsoft Word (.docx) files to clean Markdown in your browser with zero uploads. Preserves H1-H6 headings, bullet lists, and tables while stripping XML bloat.',
    keywords:
      'docx to markdown, word to markdown converter, convert docx to markdown online, word document to markdown for chatgpt, mammoth docx markdown, private docx converter',
    h1: 'Free Word (DOCX) to Markdown Converter (100% Local)',
    subtitle:
      'Strip heavy Word XML styling and turn .docx reports, PRDs, and essays into crisp, heading-accurate Markdown right in your browser.',
    engineDetail:
      'Uses Mammoth.js with explicit heading style maps (Title, Subtitle, Heading 1 through Heading 6 mapped to clean Markdown heading levels) paired with our custom HTML-to-Markdown sanitizer that normalizes nested lists and tables.',
    tokenWhy:
      'A 1.2 MB Word file is a zipped bundle of OOXML formatting tags, font tables, and revision metadata. Converting .docx to Markdown strips over 90% of structural noise so AI models focus purely on your prose and tables.',
    sampleInputName: 'Product_Requirements_v2.docx (840 KB)',
    sampleMarkdown: `# Product Requirements Document

## Scope & Goals

We are launching a **local-first document pipeline** with zero external uploads.

1. Preserve Word Title and Heading 1–6 hierarchy
2. Convert embedded tables into clean GFM pipes
3. Strip Word theme XML and inline margin rules

| Deliverable | Owner | Status |
| --- | --- | --- |
| Browser DOCX parser | Web Team | Shipped |
| Windows OCR bundle | Desktop Team | Shipped |`,
    highlights: [
      {
        title: 'Style-Mapped Heading Fidelity',
        body: 'Maps Word Title, Subtitle, and Heading 1–6 styles directly into clean #, ##, and ### Markdown headings without stray wrapper tags.',
      },
      {
        title: 'Clean GFM Tables & Lists',
        body: 'Reconstructs Word tables with normalized column counts and preserves ordered and unordered lists cleanly.',
      },
      {
        title: 'Zero Cloud Exposure',
        body: 'Ideal for legal drafts, HR policies, and client proposals — conversion runs entirely inside your local browser session.',
      },
      {
        title: 'Ready for Docs, Git, or LLMs',
        body: 'Paste straight into GitHub READMEs, Obsidian, Notion, Claude Projects, or ChatGPT Custom GPT knowledge files.',
      },
    ],
    steps: [
      {
        name: 'Select or drop your .docx file',
        text: 'Drag one or more Microsoft Word (.docx) files into the browser drop zone above.',
      },
      {
        name: 'Run local Mammoth conversion',
        text: 'Click Convert to Markdown to strip OOXML clutter and preserve headings, emphasis, links, and tables.',
      },
      {
        name: 'Export or send to AI',
        text: 'Download clean .md output, copy to clipboard, or launch directly into Claude, ChatGPT, or Gemini.',
      },
    ],
    desktopNote:
      'Need to batch-convert folders mixing Word docs with Outlook .msg emails, ZIP archives, or screenshots? Use MarkItDown for Windows.',
    faqs: [
      {
        q: 'Does converting Word (.docx) to Markdown keep my headings and bold text?',
        a: 'Yes. MarkItDown maps Word Title, Subtitle, and Heading 1 through Heading 6 styles into Markdown headings and preserves bold, italic, links, lists, and tables.',
      },
      {
        q: 'Is my Word document sent to any cloud API?',
        a: 'Never. Mammoth.js reads the file ArrayBuffer directly inside your browser so private contracts and internal documents remain on your machine.',
      },
      {
        q: 'Can I paste the Markdown output into Obsidian, GitHub, or Notion?',
        a: 'Yes. Output follows standard GitHub Flavored Markdown (GFM), making it immediately compatible with GitHub, Obsidian, Notion, Docusaurus, and LLM prompts.',
      },
      {
        q: 'What if I have legacy .doc files or Outlook .msg attachments?',
        a: 'The browser converter supports modern .docx files. For Outlook .msg files, ZIP bundles, or broader Microsoft MarkItDown plugins, use the Windows Desktop app.',
      },
    ],
  },
  '/pptx-to-markdown': {
    slug: '/pptx-to-markdown',
    shortLabel: 'PPTX to Markdown',
    badge: 'SLIDE_CONVERTER',
    formatName: 'PPTX',
    accept: '.pptx',
    title: 'PowerPoint (PPTX) to Markdown Converter — Slide-by-Slide Online',
    description:
      'Convert PowerPoint (.pptx) decks to clean slide-by-slide Markdown locally in your browser. Extracts slide titles, bullet text, and DrawingML tables with zero uploads.',
    keywords:
      'pptx to markdown, powerpoint to markdown converter, convert slides to markdown, pptx to markdown for chatgpt, extract text from powerpoint to markdown, markitdown pptx',
    h1: 'Free PowerPoint (PPTX) to Markdown Converter',
    subtitle:
      'Unpack .pptx slide decks slide-by-slide into structured Markdown headings and tables — 100% client-side in your browser.',
    engineDetail:
      'Decompresses the .pptx package locally with JSZip, sorts every ppt/slides/slideN.xml file in exact deck order, extracts title placeholders as H2 headings, parses DrawingML tables into Markdown tables, and separates slides cleanly with --- horizontal rules.',
    tokenWhy:
      'Pitch decks and lecture slides contain megabytes of XML shapes, animations, and embedded themes. Extracting only the slide headings, bullets, and tables turns a 10 MB presentation into a compact Markdown file you can study or summarize with AI in seconds.',
    sampleInputName: 'SeriesA_Pitch_Deck.pptx (6.4 MB)',
    sampleMarkdown: `# SeriesA_Pitch_Deck

<!-- Slide number: 1 -->

## Market Overview

Global document automation demand grew 3.4x as teams adopted LLM knowledge workflows.

---

<!-- Slide number: 2 -->

## Traction Summary

| Quarter | Weekly Active Users | Retention |
| --- | --- | --- |
| Q1 2026 | 4,200 | 64% |
| Q2 2026 | 11,800 | 71% |`,
    highlights: [
      {
        title: 'Ordered Slide-by-Slide Output',
        body: 'Reads slide1.xml through slideN.xml in true numerical order and annotates each section with slide markers and horizontal dividers.',
      },
      {
        title: 'Slide Title & Table Extraction',
        body: 'Promotes PowerPoint title placeholders to Markdown H2 headings and turns native slide tables into clean GFM tables.',
      },
      {
        title: 'Private Deck Processing',
        body: 'Board decks, investor updates, and exam lecture slides are unzipped solely in your browser memory — zero server uploads.',
      },
      {
        title: 'Built for Study & Executive Summaries',
        body: 'Drop lecture slides or quarterly reviews, copy the Markdown, and generate study guides or action items in Claude or ChatGPT.',
      },
    ],
    steps: [
      {
        name: 'Drop your .pptx presentation',
        text: 'Select a PowerPoint (.pptx) file up to 16 MB from your computer.',
      },
      {
        name: 'Extract slides locally',
        text: 'JSZip unpacks each slide XML locally and converts titles, paragraphs, and tables to structured Markdown.',
      },
      {
        name: 'Copy or send straight to AI',
        text: 'Download the .md file or send the full slide transcript to ChatGPT, Claude, or Gemini.',
      },
    ],
    desktopNote:
      'Have slides packed with screenshots or diagrams containing text? MarkItDown for Windows adds offline Tesseract OCR and full Microsoft MarkItDown extraction.',
    faqs: [
      {
        q: 'Does it preserve slide order and slide titles?',
        a: 'Yes. MarkItDown sorts every slide XML numerically, inserts a slide comment marker, and converts each slide title placeholder into a Markdown H2 heading.',
      },
      {
        q: 'Are tables inside PowerPoint slides extracted?',
        a: 'Yes. Native PowerPoint DrawingML tables are extracted row-by-row and formatted as standard Markdown tables.',
      },
      {
        q: 'Are confidential pitch decks uploaded anywhere?',
        a: 'No. Decompression and XML parsing happen exclusively in your browser tab with JSZip and DOMParser.',
      },
      {
        q: 'Can it read text trapped inside slide screenshots?',
        a: 'Browser extraction reads text and table XML inside the deck. For text inside embedded images, use the Windows Desktop app with bundled local Tesseract OCR.',
      },
    ],
  },
  '/xlsx-to-markdown': {
    slug: '/xlsx-to-markdown',
    shortLabel: 'XLSX & CSV to Markdown',
    badge: 'SPREADSHEET_CONVERTER',
    formatName: 'XLSX / CSV',
    accept: '.xlsx,.xls,.csv',
    title: 'Excel (XLSX) & CSV to Markdown Table Converter Online',
    description:
      'Convert Excel (.xlsx, .xls) workbooks and CSV files into clean GitHub Flavored Markdown tables locally in your browser. Multi-sheet support, auto delimiter detection, zero uploads.',
    keywords:
      'xlsx to markdown, excel to markdown table, csv to markdown converter, convert excel to markdown for chatgpt, spreadsheet to markdown online, multi-sheet excel markdown',
    h1: 'Free Excel (XLSX) & CSV to Markdown Table Converter',
    subtitle:
      'Turn multi-sheet Excel workbooks (.xlsx, .xls) and CSV exports into clean, aligned Markdown tables — 100% locally in your browser.',
    engineDetail:
      'Powered by SheetJS (xlsx) for Excel workbooks and a quote-aware CSV parser that auto-detects commas, tabs, and semicolons. Each worksheet becomes its own ## Sheet: Name section with empty rows pruned and pipe characters safely escaped.',
    tokenWhy:
      'Raw Excel XML files waste thousands of tokens on cell styles, formula metadata, and empty grid rows. Converting spreadsheets to crisp Markdown tables dramatically improves numerical accuracy when analyzing data in ChatGPT, Claude, or Gemini.',
    sampleInputName: 'Budget_2026.xlsx (410 KB)',
    sampleMarkdown: `# Budget_2026

## Sheet: Q3_Expenses

| Category | Planned (USD) | Actual (USD) | Variance |
| --- | --- | --- | --- |
| Infrastructure | 1,200 | 940 | -260 |
| Tooling | 450 | 450 | 0 |
| Design | 800 | 720 | -80 |`,
    highlights: [
      {
        title: 'Multi-Sheet Workbook Support',
        body: 'Iterates through every tab in your .xlsx or .xls workbook and outputs each sheet under its own clean H2 heading.',
      },
      {
        title: 'Smart CSV Delimiter Detection',
        body: 'Automatically detects comma, semicolon, and tab-delimited CSV files while properly handling quoted cell values.',
      },
      {
        title: 'Empty-Row Pruning & Escaping',
        body: 'Skips completely blank spreadsheet rows and escapes literal pipe characters so your Markdown tables never break.',
      },
      {
        title: 'Safe for Financial & Customer Data',
        body: 'Zero server upload means financial sheets, tax tables, and CRM CSV exports never leave your device.',
      },
    ],
    steps: [
      {
        name: 'Drop your Excel or CSV file',
        text: 'Add any .xlsx, .xls, or .csv file into the local converter box above.',
      },
      {
        name: 'Generate Markdown tables locally',
        text: 'SheetJS parses every worksheet in memory and formats aligned GFM tables with headers.',
      },
      {
        name: 'Copy into AI, GitHub, or docs',
        text: 'Copy clean Markdown tables to your clipboard, download as .md, or send straight to an LLM.',
      },
    ],
    desktopNote:
      'Working with massive workbooks or ZIP archives full of spreadsheets? MarkItDown for Windows processes local files offline using the official Microsoft MarkItDown engine.',
    faqs: [
      {
        q: 'Does it convert all sheets in an Excel workbook?',
        a: 'Yes. Every worksheet in an .xlsx or .xls workbook is converted in order, each prefixed with an H2 heading naming the sheet.',
      },
      {
        q: 'Does CSV conversion support semicolons or tabs?',
        a: 'Yes. The CSV converter inspects the header row to auto-detect comma, tab, or semicolon delimiters and respects quoted fields.',
      },
      {
        q: 'Are financial spreadsheets kept private?',
        a: 'Yes. SheetJS runs entirely in your browser tab so sensitive numbers are never uploaded to external servers.',
      },
      {
        q: 'Why use Markdown tables instead of uploading raw Excel files to LLMs?',
        a: 'Markdown tables strip styling XML and empty cells, cutting token usage and helping LLMs read row-to-column alignments reliably.',
      },
    ],
  },
  '/epub-to-markdown': {
    slug: '/epub-to-markdown',
    shortLabel: 'EPUB to Markdown',
    badge: 'EBOOK_CONVERTER',
    formatName: 'EPUB',
    accept: '.epub',
    title: 'EPUB to Markdown Converter Online — Chapter-by-Chapter Local Tool',
    description:
      'Convert DRM-free EPUB ebooks into clean chapter-by-chapter Markdown directly in your browser. Reads OPF spine order locally with zero file uploads.',
    keywords:
      'epub to markdown, convert epub to markdown online, ebook to markdown for llm, epub to md converter, browser epub converter, markitdown epub',
    h1: 'Free EPUB to Markdown Converter (Chapter-by-Chapter)',
    subtitle:
      'Unpack DRM-free .epub books in exact reading spine order and convert every XHTML chapter to clean Markdown locally in your browser.',
    engineDetail:
      'Unzips the EPUB archive locally with JSZip, reads META-INF/container.xml to locate the OPF package manifest, resolves the exact <spine> reading order, and converts each chapter XHTML file into clean Markdown separated by horizontal rules.',
    tokenWhy:
      'EPUB files bundle CSS stylesheets, navigation manifests, and verbose XHTML markup. Stripping those layers produces clean chapter text ideal for Obsidian notes, personal reading archives, or long-context LLM book analysis.',
    sampleInputName: 'Systems_Design_Handbook.epub (2.4 MB)',
    sampleMarkdown: `# Systems_Design_Handbook

# Chapter 1: Reliable Pipelines

Local-first tools keep user data private while minimizing latency across edge networks.

---

# Chapter 2: Structured Output

Consistent Markdown headings and tables make long technical manuals searchable and easy to chunk.`,
    highlights: [
      {
        title: 'True OPF Spine Reading Order',
        body: 'Parses container.xml and the OPF spine manifest so chapters appear in exact book sequence rather than alphabetical filename order.',
      },
      {
        title: 'Clean XHTML Sanitization',
        body: 'Strips inline stylesheets, scripts, and epub layout wrappers while preserving headings, blockquotes, links, lists, and tables.',
      },
      {
        title: '100% Browser-Local',
        body: 'Your DRM-free ebooks and technical manuals are unpacked exclusively on your device with zero uploads.',
      },
      {
        title: 'Ideal for Obsidian & Long-Context LLMs',
        body: 'Export entire manuals or research books into one portable .md file ready for personal knowledge management.',
      },
    ],
    steps: [
      {
        name: 'Drop your DRM-free .epub file',
        text: 'Select an .epub ebook up to 16 MB using the local converter above.',
      },
      {
        name: 'Parse chapters in spine order',
        text: 'MarkItDown unzips the archive in memory and converts every chapter XHTML file cleanly.',
      },
      {
        name: 'Download your Markdown book',
        text: 'Copy or download the unified .md file for notes, search, or AI summarization.',
      },
    ],
    desktopNote:
      'Converting large multi-book archives or ZIP bundles? MarkItDown for Windows handles large local files offline with no browser memory ceiling.',
    faqs: [
      {
        q: 'Does MarkItDown keep chapters in the right reading order?',
        a: 'Yes. It parses META-INF/container.xml and the OPF spine manifest to extract chapters in their exact book sequence.',
      },
      {
        q: 'Can it convert DRM-protected EPUB files?',
        a: 'No. Like standard open parsers, it works on DRM-free EPUB files whose XHTML chapters can be read locally.',
      },
      {
        q: 'Are my ebooks uploaded to any server?',
        a: 'No. JSZip and the DOM parser execute entirely inside your local browser session.',
      },
    ],
  },
  '/html-to-markdown': {
    slug: '/html-to-markdown',
    shortLabel: 'HTML, JSON & XML to Markdown',
    badge: 'WEB_DATA_CONVERTER',
    formatName: 'HTML / JSON / XML',
    accept: '.html,.htm,.json,.xml,.txt,.md',
    title: 'HTML, JSON & XML to Markdown Converter Online — Strip Scripts & Bloat',
    description:
      'Convert HTML web pages, XML trees, and JSON payloads to clean LLM-ready Markdown locally in your browser. Strips scripts, styles, and tags automatically.',
    keywords:
      'html to markdown converter, xml to markdown, json to markdown for llm, strip html to markdown online, clean html for chatgpt, markitdown html',
    h1: 'Free HTML, JSON & XML to Markdown Converter',
    subtitle:
      'Turn raw HTML pages, structured XML files, and minified JSON payloads into clean, readable Markdown locally in your browser.',
    engineDetail:
      'Uses the browser DOMParser to walk HTML trees while discarding <script>, <style>, <link>, and <meta> tags; walks XML hierarchy into nested Markdown headings and bold leaf nodes; and pretty-prints JSON into fenced syntax-highlighted blocks.',
    tokenWhy:
      'Raw HTML pages are often 80%+ markup, inline scripts, and CSS classes. Stripping non-content tags before prompting an LLM cuts token usage dramatically and eliminates noise from RAG embeddings.',
    sampleInputName: 'api-docs.html (320 KB)',
    sampleMarkdown: `# api-docs

## Authentication

Send a Bearer token in the \`Authorization\` header on every request.

| Header | Required | Purpose |
| --- | --- | --- |
| Authorization | Yes | Scoped session token |
| Content-Type | Yes | application/json |`,
    highlights: [
      {
        title: 'Strips Scripts, Styles & Noise',
        body: 'Automatically drops script, style, meta, and link elements from saved HTML files while preserving semantic headings, code blocks, links, and tables.',
      },
      {
        title: 'Hierarchical XML Mapping',
        body: 'Turns nested XML tags into readable Markdown headings and key-value bullets instead of raw angle-bracket walls.',
      },
      {
        title: 'Pretty-Printed JSON Fencing',
        body: 'Validates and formats minified JSON into indented fenced code blocks ready for documentation or LLM inspection.',
      },
      {
        title: 'Want 1-Click Live Webpage Capture?',
        body: 'Pair this tool with the MarkItDown Companion Extension to export live web pages and AI chat threads without saving HTML files first.',
      },
    ],
    steps: [
      {
        name: 'Drop your HTML, XML, or JSON file',
        text: 'Select .html, .htm, .xml, .json, .txt, or .md files from your computer.',
      },
      {
        name: 'Sanitize and structure locally',
        text: 'DOMParser strips boilerplate tags and converts structure to GitHub Flavored Markdown offline.',
      },
      {
        name: 'Copy or download clean Markdown',
        text: 'Download the .md output or paste straight into ChatGPT, Claude, or your documentation repo.',
      },
    ],
    desktopNote:
      'Need to convert live browser tabs or AI chats in one click? Install the free MarkItDown Companion browser extension.',
    faqs: [
      {
        q: 'Does HTML to Markdown remove script and style tags automatically?',
        a: 'Yes. Script, style, link, and meta elements are stripped automatically so only readable content, headings, links, code blocks, and tables remain.',
      },
      {
        q: 'How are XML and JSON files formatted?',
        a: 'XML trees are walked recursively into headings and bold field labels, while JSON is pretty-printed inside a fenced json code block.',
      },
      {
        q: 'Can I capture a live webpage without downloading an HTML file?',
        a: 'Yes. Install the MarkItDown Companion browser extension for Chrome, Firefox, or Edge to capture active pages and AI conversations directly.',
      },
    ],
  },
}

export const FORMAT_PAGE_LIST = Object.values(FORMAT_PAGES)

export const DOC_SECTIONS = {
  'getting-started': {
    id: 'getting-started',
    path: '/docs',
    label: 'GETTING STARTED',
    title: 'Documentation — Getting Started with MarkItDown',
    description:
      'Learn how to convert PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, and EPUB files into clean Markdown locally in your browser or with the Windows desktop app.',
    keywords:
      'markitdown documentation, getting started markitdown, local document converter guide, markdown converter tutorial',
    h1: 'Getting Started with MarkItDown',
    summary:
      'MarkItDown converts PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files into clean, structured Markdown 100% locally in your browser with a 16 MB client-side limit per file. For ZIP, Outlook MSG, local image OCR, and audio, install the Windows Desktop companion.',
  },
  'supported-formats': {
    id: 'supported-formats',
    path: '/docs/supported-formats',
    label: 'SUPPORTED FORMATS',
    title: 'Supported Formats — Web & Windows Desktop Conversion Matrix',
    description:
      'Complete list of document, spreadsheet, presentation, ebook, image OCR, and audio formats supported by MarkItDown Web and Windows Desktop.',
    keywords:
      'markitdown supported formats, pdf docx pptx xlsx epub markdown, microsoft markitdown file types, ocr formats',
    h1: 'Supported Document & Media Formats',
    summary:
      'Browser conversion supports PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, TXT/MD, and EPUB completely client-side. Windows Desktop adds ZIP, Outlook MSG, standalone image OCR (JPG, PNG, GIF, BMP, TIFF, WEBP), and audio (MP3, WAV, M4A).',
  },
  'windows-app': {
    id: 'windows-app',
    path: '/docs/windows-app',
    label: 'WINDOWS APP',
    title: 'Windows Desktop App Guide — Bundled Microsoft MarkItDown, OCR & FFmpeg',
    description:
      'Documentation for Markitdown Desktop on Windows 10 and 11. Bundled Microsoft MarkItDown Python engine, free offline Tesseract OCR, FFmpeg audio helper, and synced history.',
    keywords:
      'markitdown windows app docs, microsoft markitdown gui, local tesseract ocr windows, offline markdown desktop app',
    h1: 'MarkItDown Windows Desktop App Guide',
    summary:
      'Markitdown Desktop bundles the Microsoft MarkItDown executable, offline Tesseract OCR, and FFmpeg/FFprobe inside one Windows installer and Microsoft Store release — no separate Python, pip, OCR, or FFmpeg installation required.',
  },
  'api-reference': {
    id: 'api-reference',
    path: '/docs/api-reference',
    label: 'API REFERENCE',
    title: 'Client-Side Converter API Reference',
    description:
      'Reference for MarkItDown client-side convertFile(file) function signature, supported fileType values, and structured Markdown output shape.',
    keywords:
      'markitdown api reference, convertFile javascript, client side markdown converter api',
    h1: 'Client-Side Converter API Reference',
    summary:
      'MarkItDown processes files locally in the browser through convertFile(file), returning structured markdown text, pageCount, processingTimeMs, fileName, fileSize, and normalized fileType.',
  },
  security: {
    id: 'security',
    path: '/docs/security',
    label: 'SECURITY',
    title: 'Security & Privacy Architecture — Zero-Upload Local Processing',
    description:
      'How MarkItDown keeps your documents private: 100% local browser and desktop parsing, Clerk authentication, private Cloudflare R2 history with 7-day retention, and strict CORS.',
    keywords:
      'markitdown security, private document converter, zero upload markdown, local browser file processing',
    h1: 'Security & Local-First Privacy Architecture',
    summary:
      'All source file conversion runs locally in your browser or Windows desktop app so raw documents never leave your device. Optional synced Markdown history uses Clerk authentication and private per-user Cloudflare R2 storage with 7-day retention.',
  },
  extensions: {
    id: 'extensions',
    path: '/docs/extensions',
    label: 'EXTENSIONS',
    title: 'Browser Extension Guide — Chrome, Firefox & Edge Companion',
    description:
      'Install and use the MarkItDown Companion extension on Chrome, Firefox, and Edge to export ChatGPT, Claude, Gemini, DeepSeek, and Grok chats to Markdown or PDF with live token tracking.',
    keywords:
      'markitdown companion extension, export claude chat markdown, export chatgpt to markdown, live token tracker extension',
    h1: 'MarkItDown Companion Browser Extensions',
    summary:
      'The official MarkItDown Companion extension for Chrome, Firefox, and Edge adds live o200k_base token tracking, 1-click Markdown/PDF chat export, and workspace sync for Claude, ChatGPT, Gemini, DeepSeek, and Grok.',
  },
}

export const HOME_FAQS = [
  {
    q: 'Are my files uploaded to a cloud server when I convert them?',
    a: 'No. The web app converts PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files 100% locally in your browser. The Windows desktop app also converts all files locally on your PC.',
  },
  {
    q: 'Why convert documents to Markdown before uploading to ChatGPT or Claude?',
    a: 'Raw Office and PDF files carry heavy layout XML, fonts, and styling metadata that consume context tokens quickly. Converting to clean Markdown strips up to 93% of formatting clutter while keeping headings and tables intact.',
  },
  {
    q: 'What is the difference between the Web App and the Windows Desktop App?',
    a: 'The Web App is instant and zero-install for 10+ common document formats in any browser. The Windows Desktop App (available on the Microsoft Store and as a direct installer) bundles the full Microsoft MarkItDown engine, offline Tesseract OCR for images, and FFmpeg for audio, plus ZIP and Outlook .msg support — with zero Python setup.',
  },
  {
    q: 'How does the MarkItDown Companion browser extension work?',
    a: 'Available for Chrome, Firefox, and Edge, the Companion extension tracks live context-window tokens on ChatGPT, Claude, Gemini, DeepSeek, and Grok and exports full conversations locally to clean Markdown or PDF in one click.',
  },
  {
    q: 'Is MarkItDown free to use?',
    a: 'Yes. All browser converters, the Windows desktop app, and the Chrome, Firefox, and Edge companion extensions are free to use.',
  },
]

export const DOWNLOAD_FAQS = [
  {
    q: 'Do I need to install Python, Tesseract OCR, or FFmpeg separately?',
    a: 'No. MarkItDown for Windows bundles the compiled Microsoft MarkItDown worker, local Tesseract OCR, and FFmpeg/FFprobe inside the app so normal Windows 10 and 11 users need zero extra setup.',
  },
  {
    q: 'Should I install from the Microsoft Store or use the direct .exe installer?',
    a: 'Both include the same local engine and features. The Microsoft Store release gives you automatic background updates and skips Windows Defender SmartScreen prompts.',
  },
  {
    q: 'Why does Windows Defender SmartScreen show a warning on the direct .exe installer?',
    a: 'Newly published independent Windows installers trigger SmartScreen until code-signing reputation builds up. Click More info and then Run anyway, or install directly from the official Microsoft Store listing.',
  },
  {
    q: 'What extra formats does the Windows app support beyond the web app?',
    a: 'In addition to PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, TXT/MD, and EPUB, the Windows desktop app supports ZIP archives, Outlook .msg emails, offline image OCR (JPG, PNG, GIF, BMP, TIFF, WEBP), and audio files (MP3, WAV, M4A).',
  },
]

export const AI_CHAT_EXPORT_FAQS = [
  {
    q: 'Which AI chat platforms does MarkItDown Companion support?',
    a: 'MarkItDown Companion works directly inside Claude (claude.ai), ChatGPT (chatgpt.com), Gemini (gemini.google.com), DeepSeek (chat.deepseek.com), and Grok (grok.com).',
  },
  {
    q: 'Does the extension send my AI chat logs to external servers?',
    a: 'No. DOM extraction, o200k_base token counting, Markdown formatting, and offscreen PDF generation run 100% locally in your browser.',
  },
  {
    q: 'Which browsers can install MarkItDown Companion?',
    a: 'Official releases are published on the Chrome Web Store, Mozilla Firefox Add-ons, and Microsoft Edge Add-ons.',
  },
  {
    q: 'How does live token tracking help prevent message limit cutoffs?',
    a: 'The extension counts tokens in real time as conversations grow, updating status indicators at 70% and 90% capacity and generating clean Markdown handoff snapshots so you can continue cleanly in a fresh chat.',
  },
]

export const REDIRECT_ROUTES = {
  '/download': '/download/windows',
  '/docs/getting-started': '/docs',
}

export const NOINDEX_ROUTE_META = {
  '/login': {
    title: 'Login or Sign Up',
    description: 'Sign in to MarkItDown to sync your recent conversion history across web, extension, and Windows desktop.',
  },
  '/auth/callback': {
    title: 'Completing Sign In',
    description: 'Verifying your MarkItDown authentication session.',
  },
  '/forgot-password': {
    title: 'Forgot Password',
    description: 'Reset your MarkItDown account password.',
  },
  '/reset-password': {
    title: 'Reset Password',
    description: 'Complete your MarkItDown account password reset.',
  },
  '/history': {
    title: 'Conversion History',
    description: 'View and manage your private synced Markdown conversion history.',
  },
  '/profile': {
    title: 'Profile Settings',
    description: 'Manage your MarkItDown account profile and preferences.',
  },
  '/thank-you': {
    title: 'Thank You for Trying MarkItDown Companion',
    description: 'Share optional feedback to help improve the MarkItDown Companion browser extension.',
  },
  '/uninstall': {
    title: 'Thank You for Trying MarkItDown Companion',
    description: 'Share optional feedback to help improve the MarkItDown Companion browser extension.',
  },
  '/admin/growth': {
    title: 'Restricted Access',
    description: 'Authorized access required.',
  },
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}

export function howToSchema(name, description, steps) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  }
}

export const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'NeoSparkX Software Agency',
  url: 'https://neosparkx.com',
  logo: `${SITE_URL}/icon-512.png`,
}

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description:
    'Privacy-first document-to-Markdown converter suite (Web App, Windows Desktop App with bundled OCR, and Chrome/Firefox/Edge Companion Extension).',
  publisher: {
    '@type': 'Organization',
    name: 'NeoSparkX Software Agency',
    url: 'https://neosparkx.com',
  },
}

export const WEB_APP_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'MarkItDown Web Converter',
  url: `${SITE_URL}/`,
  description:
    'Convert PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files to clean LLM-ready Markdown 100% locally in your browser with zero file uploads.',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires a modern web browser with JavaScript enabled',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: [
    'PDF to Markdown with table detection',
    'DOCX to Markdown with heading style maps',
    'PPTX slide-by-slide to Markdown',
    'XLSX and CSV to Markdown tables',
    'EPUB chapter-by-chapter to Markdown',
    'HTML, JSON, and XML to Markdown',
    '100% client-side browser processing with zero uploads',
    'One-click send to ChatGPT, Claude, Gemini, DeepSeek, and Grok',
  ],
  author: {
    '@type': 'Organization',
    name: 'NeoSparkX Software Agency',
    url: 'https://neosparkx.com',
  },
}

export const WINDOWS_APP_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MarkItDown Desktop',
  alternateName: 'Markitdown desktop',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Windows 10, Windows 11',
  softwareVersion: '1.1.1',
  fileSize: '352MB',
  url: `${SITE_URL}/download/windows`,
  downloadUrl: EXTENSION_LINKS.windowsInstaller,
  sameAs: EXTENSION_LINKS.microsoftStore,
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description:
    'Offline Windows desktop app bundling Microsoft MarkItDown, local Tesseract OCR, and FFmpeg/FFprobe for PDF, DOCX, PPTX, XLSX, EPUB, ZIP, Outlook MSG, images, and audio.',
  author: {
    '@type': 'Organization',
    name: 'NeoSparkX Software Agency',
    url: 'https://neosparkx.com',
  },
}

export const EXTENSION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MarkItDown Companion Browser Extension',
  applicationCategory: 'BrowserApplication',
  operatingSystem: 'Windows, macOS, Linux, ChromeOS',
  url: `${SITE_URL}/ai-chat-export`,
  sameAs: [EXTENSION_LINKS.chrome, EXTENSION_LINKS.firefox, EXTENSION_LINKS.edge],
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description:
    'Browser extension for Chrome, Firefox, and Edge that tracks live AI token usage and exports ChatGPT, Claude, Gemini, DeepSeek, and Grok conversations to clean Markdown or PDF locally.',
  author: {
    '@type': 'Organization',
    name: 'NeoSparkX Software Agency',
    url: 'https://neosparkx.com',
  },
}

export function buildPreRenderShell(mainHtml) {
  return `<div class="seo-prerender" style="font-family:'Libre Franklin',sans-serif;background:#F4F4F0;color:#000;min-height:100vh">
<header style="border-bottom:1px solid #000;padding:16px 24px">
  <nav aria-label="Primary navigation" style="max-width:1024px;margin:0 auto;display:flex;gap:16px;flex-wrap:wrap;align-items:center;justify-content:space-between">
    <a href="/" style="font-family:'JetBrains Mono',monospace;font-weight:700;color:#000;text-decoration:none">MARKITDOWN</a>
    <div style="display:flex;gap:16px;flex-wrap:wrap">
      <a href="/pdf-to-markdown">PDF to Markdown</a>
      <a href="/docx-to-markdown">DOCX to Markdown</a>
      <a href="/pptx-to-markdown">PPTX to Markdown</a>
      <a href="/xlsx-to-markdown">XLSX to Markdown</a>
      <a href="/ai-chat-export">AI Chat Export</a>
      <a href="/download/windows">Windows App</a>
      <a href="/resources">Resources</a>
      <a href="/docs">Documentation</a>
    </div>
  </nav>
</header>
<main style="max-width:1024px;margin:0 auto;padding:32px 24px">
${mainHtml}
</main>
<footer style="border-top:1px solid #000;padding:24px;margin-top:48px">
  <div style="max-width:1024px;margin:0 auto">
    <p>&copy; 2026 <a href="https://neosparkx.com">NeoSparkX</a>. All rights reserved.</p>
    <nav aria-label="Footer navigation" style="display:flex;gap:16px;flex-wrap:wrap">
      <a href="/pdf-to-markdown">PDF to Markdown</a>
      <a href="/docx-to-markdown">DOCX to Markdown</a>
      <a href="/pptx-to-markdown">PPTX to Markdown</a>
      <a href="/xlsx-to-markdown">XLSX &amp; CSV to Markdown</a>
      <a href="/epub-to-markdown">EPUB to Markdown</a>
      <a href="/html-to-markdown">HTML, JSON &amp; XML to Markdown</a>
      <a href="/ai-chat-export">Companion Extension</a>
      <a href="/download/windows">Download for Windows</a>
      <a href="/resources">Guides &amp; Comparisons</a>
      <a href="/docs">Docs</a>
      <a href="/docs/supported-formats">Supported Formats</a>
      <a href="/docs/windows-app">Windows App Guide</a>
      <a href="/docs/api-reference">API Reference</a>
      <a href="/docs/security">Security</a>
      <a href="/docs/extensions">Extensions</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
    </nav>
  </div>
</footer>
</div>`
}

function renderFaqHtml(faqs) {
  return `<section><h2>Frequently Asked Questions</h2>${faqs
    .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
    .join('')}</section>`
}

export function normalizePathname(rawPathname = '/') {
  if (!rawPathname || rawPathname === '/') return '/'
  return rawPathname.replace(/\/+$/, '') || '/'
}

export function getRouteSEO(rawPathname = '/') {
  const pathname = normalizePathname(rawPathname)

  if (REDIRECT_ROUTES[pathname]) {
    return {
      status: 301,
      redirectTo: REDIRECT_ROUTES[pathname],
      robots: NOINDEX_ROBOTS,
    }
  }

  // 1. Homepage
  if (pathname === '/') {
    const title = 'Document to Markdown Converter — PDF, DOCX, PPTX, XLSX & More'
    const fullTitle = `${SITE_NAME} | ${title}`
    const description =
      'Convert PDF, Word (DOCX), PowerPoint (PPTX), Excel (XLSX), CSV, EPUB, and HTML files to clean LLM-ready Markdown 100% locally in your browser. Zero uploads, plus Windows Desktop OCR app and Chrome/Firefox/Edge extension.'
    const preRenderHtml = buildPreRenderShell(`
      <h1>Document to Markdown Converter — Stop Hitting Claude &amp; ChatGPT Limits</h1>
      <p><strong>Raw files waste your AI message limits on hidden formatting.</strong> MarkItDown converts PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, TXT, and EPUB files into clean, structured Markdown 100% locally in your browser so you can chat up to 14x longer with zero file uploads.</p>
      <section>
        <h2>Free Browser-Local Document Converters</h2>
        <ul>
          <li><a href="/pdf-to-markdown">PDF to Markdown Converter</a> — coordinate-based table detection and page boundaries.</li>
          <li><a href="/docx-to-markdown">Word (DOCX) to Markdown Converter</a> — preserves Word heading styles, lists, and tables.</li>
          <li><a href="/pptx-to-markdown">PowerPoint (PPTX) to Markdown Converter</a> — slide-by-slide titles, text, and tables.</li>
          <li><a href="/xlsx-to-markdown">Excel (XLSX) &amp; CSV to Markdown Table Converter</a> — multi-sheet GFM tables.</li>
          <li><a href="/epub-to-markdown">EPUB to Markdown Converter</a> — chapter-by-chapter spine order extraction.</li>
          <li><a href="/html-to-markdown">HTML, JSON &amp; XML to Markdown Converter</a> — strips scripts and formatting bloat.</li>
        </ul>
      </section>
      <section>
        <h2>Windows Desktop App with Bundled Microsoft MarkItDown, Local OCR &amp; FFmpeg</h2>
        <p>Need ZIP archives, Outlook MSG files, offline Tesseract OCR for scanned images, or audio workflows? <a href="/download/windows">Download MarkItDown for Windows</a> (available on the Microsoft Store and as a direct Windows x64 installer) with zero Python or pip setup.</p>
      </section>
      <section>
        <h2>MarkItDown Companion Browser Extension</h2>
        <p>Track live AI token consumption and export conversations from Claude, ChatGPT, Gemini, DeepSeek, and Grok to Markdown or PDF locally. <a href="/ai-chat-export">Explore MarkItDown Companion for Chrome, Firefox, and Edge</a>.</p>
      </section>
      ${renderFaqHtml(HOME_FAQS)}
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords:
        'markdown converter, PDF to markdown, DOCX to markdown, PPTX to markdown, XLSX to markdown, Microsoft MarkItDown online, LLM markdown converter, private browser converter, MarkItDown',
      canonical: `${SITE_URL}/`,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      schemas: [ORG_SCHEMA, WEBSITE_SCHEMA, WEB_APP_SCHEMA, WINDOWS_APP_SCHEMA, faqSchema(HOME_FAQS)],
      preRenderHtml,
    }
  }

  // 2. Format converter pages
  if (FORMAT_PAGES[pathname]) {
    const page = FORMAT_PAGES[pathname]
    const fullTitle = `${page.title} | ${SITE_NAME}`
    const canonical = `${SITE_URL}${page.slug}`
    const siblings = FORMAT_PAGE_LIST.filter((p) => p.slug !== page.slug)
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>${escapeHtml(page.shortLabel)}</span></nav>
      <h1>${escapeHtml(page.h1)}</h1>
      <p>${escapeHtml(page.subtitle)}</p>
      <section>
        <h2>How Local ${escapeHtml(page.formatName)} Conversion Works</h2>
        <p>${escapeHtml(page.engineDetail)}</p>
        <p>${escapeHtml(page.tokenWhy)}</p>
      </section>
      <section>
        <h2>Key Capabilities</h2>
        <ul>${page.highlights
          .map((h) => `<li><strong>${escapeHtml(h.title)}:</strong> ${escapeHtml(h.body)}</li>`)
          .join('')}</ul>
      </section>
      <section>
        <h2>How to Convert ${escapeHtml(page.formatName)} to Markdown</h2>
        <ol>${page.steps
          .map((s) => `<li><strong>${escapeHtml(s.name)}:</strong> ${escapeHtml(s.text)}</li>`)
          .join('')}</ol>
      </section>
      <section>
        <h2>Example Output (${escapeHtml(page.sampleInputName)})</h2>
        <pre><code>${escapeHtml(page.sampleMarkdown)}</code></pre>
      </section>
      <section>
        <h2>Offline Desktop &amp; More Converters</h2>
        <p>${escapeHtml(page.desktopNote)} <a href="/download/windows">Download MarkItDown for Windows</a> or read the <a href="/docs/supported-formats">Supported Formats documentation</a>.</p>
        <ul>${siblings
          .map((s) => `<li><a href="${s.slug}">${escapeHtml(s.shortLabel)} Converter</a></li>`)
          .join('')}</ul>
      </section>
      ${renderFaqHtml(page.faqs)}
    `)
    return {
      status: 200,
      title: page.title,
      fullTitle,
      description: page.description,
      keywords: page.keywords,
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: `${page.shortLabel} Converter — ${SITE_NAME}`,
      schemas: [
        {
          ...WEB_APP_SCHEMA,
          name: `MarkItDown ${page.shortLabel} Converter`,
          url: canonical,
          description: page.description,
        },
        howToSchema(`How to Convert ${page.formatName} to Markdown`, page.subtitle, page.steps),
        faqSchema(page.faqs),
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: page.shortLabel, url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  // 3. AI Chat Export / Browser Extension landing page
  if (pathname === '/ai-chat-export') {
    const title = 'Export ChatGPT, Claude, Gemini, DeepSeek & Grok Chats to Markdown or PDF'
    const fullTitle = `${title} | ${SITE_NAME}`
    const description =
      'MarkItDown Companion is a free Chrome, Firefox, and Edge extension that exports AI chats to clean Markdown or PDF locally and tracks live context-window tokens.'
    const canonical = `${SITE_URL}/ai-chat-export`
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>AI Chat Export Extension</span></nav>
      <h1>Export ChatGPT, Claude, Gemini, DeepSeek &amp; Grok Chats to Markdown</h1>
      <p>Install the free MarkItDown Companion browser extension on Chrome, Firefox, or Edge to track real-time o200k_base token usage, generate session handoff prompts, and export full AI conversations to clean Markdown or PDF 100% locally.</p>
      <section>
        <h2>Supported AI Platforms</h2>
        <ul>
          <li>Claude (claude.ai) — export full threads, code blocks, and live context meter</li>
          <li>ChatGPT (chatgpt.com) — one-click Markdown or printable PDF chat archive</li>
          <li>Gemini (gemini.google.com) — structured prompt and response extraction</li>
          <li>DeepSeek (chat.deepseek.com) — clean local Markdown archive</li>
          <li>Grok (grok.com) — private local conversation export</li>
        </ul>
      </section>
      <section>
        <h2>Install MarkItDown Companion</h2>
        <ul>
          <li><a href="${EXTENSION_LINKS.chrome}">Get MarkItDown Companion for Chrome</a></li>
          <li><a href="${EXTENSION_LINKS.firefox}">Get MarkItDown Companion for Firefox</a></li>
          <li><a href="${EXTENSION_LINKS.edge}">Get MarkItDown Companion for Microsoft Edge</a></li>
        </ul>
        <p>Need to convert local documents before pasting into chat? Try our <a href="/pdf-to-markdown">PDF to Markdown</a>, <a href="/docx-to-markdown">DOCX to Markdown</a>, or <a href="/download/windows">Windows Desktop App</a>.</p>
      </section>
      ${renderFaqHtml(AI_CHAT_EXPORT_FAQS)}
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords:
        'export claude chat to markdown, export chatgpt to markdown, export gemini chat pdf, ai chat token counter extension, markitdown companion chrome firefox edge',
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'MarkItDown Companion Browser Extension for Chrome, Firefox, and Edge',
      schemas: [
        EXTENSION_SCHEMA,
        faqSchema(AI_CHAT_EXPORT_FAQS),
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'AI Chat Export Extension', url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  // 4. Windows Desktop Download page
  if (pathname === '/download/windows') {
    const title = 'MarkItDown Desktop for Windows — Offline PDF & OCR to Markdown'
    const fullTitle = `${title} | ${SITE_NAME}`
    const description =
      'Convert PDF, Word, Excel, PowerPoint, Outlook MSG, scanned images (offline OCR), and audio to clean Markdown locally on Windows 10 & 11 via Microsoft Store or x64 installer.'
    const canonical = `${SITE_URL}/download/windows`
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Download for Windows</span></nav>
      <h1>Download MarkItDown for Windows (Offline Converter + Local OCR)</h1>
      <p>Run the full Microsoft MarkItDown engine locally on Windows 10 and 11 with a clean desktop interface. Includes bundled Python worker, free offline Tesseract OCR for images, and FFmpeg/FFprobe for audio — zero command-line setup required.</p>
      <section>
        <h2>Install Options</h2>
        <ul>
          <li><a href="${EXTENSION_LINKS.microsoftStore}">Install from the Official Microsoft Store</a> — automatic updates and zero SmartScreen warning.</li>
          <li><a href="${EXTENSION_LINKS.windowsInstaller}">Direct Windows x64 Installer (MarkItDown Setup 1.1.1.exe, 352.2 MB)</a> — standalone local installer with SmartScreen walkthrough.</li>
        </ul>
      </section>
      <section>
        <h2>Supported Desktop Formats (25+ Extensions)</h2>
        <p>PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, TXT/MD, EPUB, ZIP archives, Outlook MSG emails, standalone image OCR (JPG, PNG, GIF, BMP, TIFF, WEBP), and audio (MP3, WAV, M4A).</p>
        <p>Prefer instant browser conversion with no download? Try <a href="/pdf-to-markdown">PDF to Markdown</a>, <a href="/docx-to-markdown">DOCX to Markdown</a>, or read the <a href="/docs/windows-app">Windows App Documentation</a>.</p>
      </section>
      <section>
        <h2>Windows Defender SmartScreen Guide</h2>
        <ol>
          <li>When Windows shows the &ldquo;Windows protected your PC&rdquo; dialog, click <strong>More info</strong>.</li>
          <li>Click <strong>Run anyway</strong> to launch the MarkItDown Setup installer.</li>
          <li>Sign in with your MarkItDown account (or convert locally) and sync history across web and desktop.</li>
        </ol>
      </section>
      ${renderFaqHtml(DOWNLOAD_FAQS)}
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords:
        'download markitdown windows, microsoft markitdown gui, markitdown desktop app, offline pdf ocr markdown windows, markitdown microsoft store',
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'Download MarkItDown Desktop for Windows 10 and 11',
      schemas: [
        WINDOWS_APP_SCHEMA,
        howToSchema(
          'How to Install MarkItDown Desktop on Windows',
          'Install MarkItDown for Windows via the Microsoft Store or the direct Windows x64 installer.',
          [
            {
              name: 'Choose Microsoft Store or Direct Installer',
              text: 'Install from the Microsoft Store for automatic updates, or download MarkItDown Setup 1.1.1.exe.',
            },
            {
              name: 'Approve Windows SmartScreen if using the direct installer',
              text: 'Click More info and then Run anyway on the Windows Defender SmartScreen dialog.',
            },
            {
              name: 'Convert local files offline',
              text: 'Launch MarkItDown Desktop to drag and drop PDFs, Office files, ZIPs, Outlook MSG, images, or audio locally.',
            },
          ]
        ),
        faqSchema(DOWNLOAD_FAQS),
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Download for Windows', url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  // 5. Documentation Hub & Sub-sections
  const docMatch =
    pathname === '/docs'
      ? DOC_SECTIONS['getting-started']
      : pathname.startsWith('/docs/')
        ? DOC_SECTIONS[pathname.slice('/docs/'.length)]
        : null

  if (docMatch) {
    const fullTitle = `${docMatch.title} | ${SITE_NAME}`
    const canonical = `${SITE_URL}${docMatch.path}`
    const docNavHtml = Object.values(DOC_SECTIONS)
      .map((s) => `<li><a href="${s.path}">${escapeHtml(s.label)}</a></li>`)
      .join('')
    const crumbs =
      docMatch.id === 'getting-started'
        ? [
            { name: 'Home', url: `${SITE_URL}/` },
            { name: 'Documentation', url: `${SITE_URL}/docs` },
          ]
        : [
            { name: 'Home', url: `${SITE_URL}/` },
            { name: 'Documentation', url: `${SITE_URL}/docs` },
            { name: docMatch.label, url: canonical },
          ]
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/docs">Documentation</a>${
        docMatch.id !== 'getting-started' ? ` / <span>${escapeHtml(docMatch.label)}</span>` : ''
      }</nav>
      <h1>${escapeHtml(docMatch.h1)}</h1>
      <p>${escapeHtml(docMatch.summary)}</p>
      <section>
        <h2>Documentation Sections</h2>
        <ul>${docNavHtml}</ul>
      </section>
      <section>
        <h2>Try Browser Converters Directly</h2>
        <ul>${FORMAT_PAGE_LIST.map(
          (f) => `<li><a href="${f.slug}">${escapeHtml(f.shortLabel)}</a></li>`
        ).join('')}<li><a href="/ai-chat-export">MarkItDown Companion Extension</a></li><li><a href="/download/windows">Download Windows Desktop App</a></li></ul>
      </section>
    `)
    return {
      status: 200,
      title: docMatch.title,
      fullTitle,
      description: docMatch.description,
      keywords: docMatch.keywords,
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'article',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: `${docMatch.h1} — ${SITE_NAME}`,
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'TechArticle',
          headline: docMatch.h1,
          description: docMatch.description,
          url: canonical,
          author: ORG_SCHEMA,
          publisher: ORG_SCHEMA,
        },
        breadcrumbSchema(crumbs),
      ],
      preRenderHtml,
    }
  }

  // 6. Legal pages
  if (pathname === '/privacy') {
    const title = 'Privacy Policy'
    const fullTitle = `${title} | ${SITE_NAME}`
    const description =
      'Privacy policy for MarkItDown Web, Companion Extension, and Windows Desktop App. All document processing happens locally on your device with zero source file uploads.'
    const canonical = `${SITE_URL}/privacy`
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Privacy Policy</span></nav>
      <h1>Privacy Policy</h1>
      <p>Last updated: June 2, 2026. When you use MarkItDown, provided by NeoSparkX Software Agency, your files are processed locally inside your web browser or Windows desktop app. We do not upload, store, or transmit your raw source files to external conversion servers.</p>
      <p>Optional synced conversion history uses Clerk authentication and private Cloudflare R2 storage with automatic 7-day retention. Contact support@neosparkx.com with any questions.</p>
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords: 'markitdown privacy policy, local document processing, zero upload privacy',
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'MarkItDown Privacy Policy',
      schemas: [
        { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Privacy Policy', url: canonical },
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Privacy Policy', url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  if (pathname === '/terms') {
    const title = 'Terms of Service'
    const fullTitle = `${title} | ${SITE_NAME}`
    const description =
      'Terms of service for using MarkItDown, a free local-first document to Markdown converter suite by NeoSparkX Software Agency.'
    const canonical = `${SITE_URL}/terms`
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Terms of Service</span></nav>
      <h1>Terms of Service</h1>
      <p>Last updated: June 1, 2026. By accessing or using MarkItDown, provided by NeoSparkX Software Agency, you retain full ownership of all local documents you convert. Built with acknowledgement to the open-source Microsoft MarkItDown project.</p>
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords: 'markitdown terms of service, terms of use',
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: 'MarkItDown Terms of Service',
      schemas: [
        { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Terms of Service', url: canonical },
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Terms of Service', url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  // 6b. Resources Hub static fallback (Worker injects live dynamic indexPages when serving /resources)
  if (pathname === '/resources') {
    const title = 'Markdown Converters, AI Workflow Guides & Tool Comparisons'
    const fullTitle = `${title} | ${SITE_NAME}`
    const description =
      'Explore browser-local document converters, LLM token optimization guides, RAG pipelines, and honest comparisons for MarkItDown Web, Desktop OCR, and Companion Extension.'
    const canonical = `${SITE_URL}/resources`
    const preRenderHtml = buildPreRenderShell(`
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Resources</span></nav>
      <h1>MarkItDown Resources: Converters, Guides &amp; Comparisons</h1>
      <p>${escapeHtml(description)}</p>
      <section>
        <h2>Core Browser-Local Converters</h2>
        <ul>${FORMAT_PAGE_LIST.map(
          (f) => `<li><a href="${f.slug}">${escapeHtml(f.shortLabel)}</a> — ${escapeHtml(f.description)}</li>`
        ).join('')}<li><a href="/ai-chat-export">AI Chat Export Extension</a></li><li><a href="/download/windows">Windows Desktop App with Local OCR</a></li></ul>
      </section>
    `)
    return {
      status: 200,
      title,
      fullTitle,
      description,
      keywords:
        'markitdown resources, markdown guides, llm token optimization, pdf to markdown workflows, markitdown comparisons',
      canonical,
      robots: INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: `MarkItDown Resources Hub — ${SITE_NAME}`,
      schemas: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: canonical, description },
        breadcrumbSchema([
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Resources', url: canonical },
        ]),
      ],
      preRenderHtml,
    }
  }

  // 7. Private / auth / utility noindex routes
  if (NOINDEX_ROUTE_META[pathname]) {
    const meta = NOINDEX_ROUTE_META[pathname]
    const fullTitle = `${meta.title} | ${SITE_NAME}`
    const canonical = `${SITE_URL}${pathname}`
    return {
      status: 200,
      title: meta.title,
      fullTitle,
      description: meta.description,
      keywords: 'markitdown account',
      canonical,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      ogImageAlt: SITE_NAME,
      schemas: [],
      preRenderHtml: buildPreRenderShell(`<h1>${escapeHtml(meta.title)}</h1><p>${escapeHtml(meta.description)}</p>`),
    }
  }

  // 8. Real HTTP 404 for unknown routes (prevents SPA soft-404s)
  return {
    status: 404,
    title: 'Page Not Found (404)',
    fullTitle: `Page Not Found | ${SITE_NAME}`,
    description: 'The requested MarkItDown page could not be found. Explore our free browser Markdown converters, Windows app, or documentation.',
    keywords: 'markitdown 404',
    canonical: `${SITE_URL}${pathname}`,
    robots: NOINDEX_ROBOTS,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: SITE_NAME,
    schemas: [],
    preRenderHtml: buildPreRenderShell(
      `<h1>404 — Page Not Found</h1><p>This page does not exist. Start from the <a href="/">MarkItDown homepage</a>, try the <a href="/pdf-to-markdown">PDF to Markdown converter</a>, or browse the <a href="/docs">documentation</a>.</p>`
    ),
  }
}

export function renderSeoHtml(templateHtml, seo) {
  let html = templateHtml

  const replaceTag = (pattern, replacement) => {
    if (pattern.test(html)) {
      html = html.replace(pattern, replacement)
    }
  }

  replaceTag(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.fullTitle)}</title>`)
  replaceTag(
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`
  )
  replaceTag(
    /<meta\s+name="keywords"[^>]*>/i,
    `<meta name="keywords" content="${escapeHtml(seo.keywords || '')}" />`
  )
  replaceTag(
    /<meta\s+name="robots"[^>]*>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`
  )
  replaceTag(
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`
  )
  replaceTag(
    /<meta\s+property="og:type"[^>]*>/i,
    `<meta property="og:type" content="${escapeHtml(seo.ogType || 'website')}" />`
  )
  replaceTag(
    /<meta\s+property="og:url"[^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonical)}" />`
  )
  replaceTag(
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(seo.fullTitle)}" />`
  )
  replaceTag(
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
  )
  replaceTag(
    /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${escapeHtml(seo.ogImage || DEFAULT_OG_IMAGE)}" />`
  )
  replaceTag(
    /<meta\s+property="og:image:alt"[^>]*>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt || DEFAULT_OG_IMAGE_ALT)}" />`
  )
  replaceTag(
    /<meta\s+name="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.fullTitle)}" />`
  )
  replaceTag(
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
  )
  replaceTag(
    /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.ogImage || DEFAULT_OG_IMAGE)}" />`
  )
  replaceTag(
    /<meta\s+name="twitter:image:alt"[^>]*>/i,
    `<meta name="twitter:image:alt" content="${escapeHtml(seo.ogImageAlt || DEFAULT_OG_IMAGE_ALT)}" />`
  )

  const jsonLdScripts = (seo.schemas || [])
    .map(
      (schema) =>
        `<script type="application/ld+json" data-seo-managed="true">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
    )
    .join('\n  ')

  replaceTag(
    /<!-- SEO_JSONLD_START -->[\s\S]*?<!-- SEO_JSONLD_END -->/,
    `<!-- SEO_JSONLD_START -->\n  ${jsonLdScripts}\n  <!-- SEO_JSONLD_END -->`
  )

  if (seo.preRenderHtml) {
    replaceTag(/<div id="root"><\/div>/i, `<div id="root">${seo.preRenderHtml}</div>`)
  }

  if (seo.embeddedData) {
    const safeJson = JSON.stringify(seo.embeddedData).replace(/</g, '\\u003c')
    replaceTag(
      /<\/body>/i,
      `<script id="__GROWTH_DATA__" type="application/json">${safeJson}</script>\n</body>`
    )
  }

  return html
}
