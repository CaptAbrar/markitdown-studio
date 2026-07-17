# ⬛ MARKITDOWN

> **A Neo-Brutalist web application for converting documents into clean, structured Markdown.**

MarkItDown is a privacy-first, client-side document converter that allows you to transform your PDF, DOCX, and PPTX files into Markdown text instantly. Designed with raw utility and a bold Neo-Brutalist aesthetic, it prioritizes speed, efficiency, and data security. 

All file processing happens locally in your browser, your documents are never uploaded to any external servers.

---

## ✨ Features

- **Client-Side Processing**: 100% of file conversion happens in the browser. Absolute privacy with zero server-side storage.
- **Multiple Formats**: Support for PDF, DOCX, and HTML extraction (with more advanced formats available in the Pro tier).
- **Neo-Brutalist UI**: Stripped back, high-contrast, utility-first interface.
- **Conversion History**: Keep track of your past document conversions (Pro feature powered by Supabase).
- **One-Click Actions**: Easily copy the generated Markdown to your clipboard or download it as a `.md` file.

## 🛠️ Tech Stack

- **Framework**: React 19 + Vite
- **Routing**: React Router v7
- **Styling**: Tailwind CSS v4 (Strict Neo-Brutalist Design System)
- **Database & Auth**: Supabase (Conversion History)
- **Core Libraries**:
  - `mammoth.js`, DOCX to HTML/Markdown conversion
  - `pdfjs-dist`, PDF text extraction

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or yarn
- A Supabase Project (for Conversion History features)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/markitdown.git
   cd markitdown
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env.local` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open the app**
   Visit `http://localhost:5173` in your browser.

## 🎨 Design Philosophy

MarkItDown strictly adheres to **Neo-Brutalist** design principles:
- **No Border Radius**: Every element is perfectly sharp (`border-radius: 0`).
- **High Contrast**: `#000000` on `#F4F4F0`.
- **Typography**: `Libre Franklin` for body and display text, `JetBrains Mono` for code blocks and specific labels.
- **Micro-interactions**: Subtle but deliberate hover states and animations.

## 🛡️ Privacy by Design

We respect your data. By leveraging modern Web APIs and WebAssembly (WASM), MarkItDown is capable of processing complex documents directly on your machine. This means:
- No file size limits dictated by a server.
- No risk of data breaches.
- Complete compliance with internal corporate data policies.

## 📄 License

© 2026 MarkItDown. All rights reserved.

## Windows desktop app

The Electron build reuses this React UI and the same Supabase project. In desktop mode, conversion is delegated to Microsoft MarkItDown through `python/markitdown_worker.py`.

### Why use the desktop app?

The web app is still the fastest option for common browser-supported conversions. It runs entirely in the browser and is great for PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, TXT/MD, and EPUB workflows.

The desktop app is an extra companion for users who need the broader Microsoft MarkItDown Python engine. Microsoft MarkItDown supports more conversion paths than the browser implementation can safely ship, including ZIP files, Outlook messages, image OCR, audio, optional plugins, and cloud-assisted Azure conversion options. The desktop app keeps the same account, Supabase auth, and synced conversion history, but lets the converter run locally on Windows with the Python package and installed tools.

Use the desktop app when:
- You need a file type from the Microsoft MarkItDown repo that the web app does not support.
- You want the official Python MarkItDown engine instead of the browser fallback converters.
- You want desktop file picker and drag-and-drop workflows for local documents.
- You want your conversion history to stay synced with the same web account.
- You are converting files that need installed Python extras, local OCR, or FFmpeg-backed audio handling.

### New user desktop walkthrough

1. Install the desktop prerequisites listed below.
2. Start the app with `npm run dev:electron` during development, or install the Windows build created by `npm run build:electron`.
3. Open the desktop app and choose **Continue in Browser**.
4. Sign in with the same email/password or Google account used by the web app.
5. After successful auth, the browser hands the session back to the desktop app with `markitdown://auth/callback`.
6. Go to **New Conversion**.
7. Drag files into the drop zone or click **Select File**. You can select multiple files.
8. Click **Convert to Markdown**. Desktop conversion runs through `python/markitdown_worker.py` using Microsoft MarkItDown with plugins enabled.
9. Review the Markdown result, download one file, download all successful conversions as a ZIP, or send the output into your LLM workflow.
10. Open **History** to see synced conversion records from the same Supabase account.

Raw source files remain on the local machine. The app stores conversion metadata and Markdown output in the existing Supabase-backed history, matching the current web app behavior.

### What Windows users need installed

The current Electron build ships the desktop UI and Python worker script, but not a full embedded Python runtime. That means every Windows machine running the desktop app still needs these local prerequisites:

- Node.js 18+ for development workflows
- Python 3.10 or newer, added to `PATH`
- Python packages:
  - `py -m pip install "markitdown[all]" pillow pytesseract`
- Optional but recommended:
  - FFmpeg on `PATH` for audio conversion support
  - Tesseract OCR on `PATH` for free local image OCR

### Local OCR setup for the desktop app

The desktop app uses free local Tesseract OCR for standalone image files. No LLM API key is required.

```powershell
# 1. Install the Python wrapper
py -m pip install pillow pytesseract

# 2. Install Tesseract OCR for Windows
winget install --id tesseract-ocr.tesseract --exact

# 3. Verify it if it is on PATH
tesseract --version

# 4. If Tesseract is not on PATH, point the app to it before launch
$env:TESSERACT_CMD="C:\Program Files\Tesseract-OCR\tesseract.exe"

# Optional language/config overrides
$env:TESSERACT_LANG="eng"
$env:TESSERACT_CONFIG="--oem 3 --psm 6"

npm run dev:electron
```

The worker also checks the normal Windows install folders automatically, so `TESSERACT_CMD` is only needed when Tesseract was installed somewhere custom.

What this enables:

- Standalone image OCR for `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.tif`, `.tiff`, and `.webp`
- Local OCR with no network calls and no API key
- Optional multilingual OCR when the matching Tesseract language data is installed and `TESSERACT_LANG` is set

Without Tesseract installed:

- Standard MarkItDown conversions still work
- Standalone image files fail with a clear setup error
- The app tells the user to install Tesseract or set `TESSERACT_CMD`

Run the desktop app with `npm run dev:electron`. Build a Windows installer with `npm run build:electron`.

In Supabase Auth URL configuration, allow both `markitdown://auth/callback` and the hosted callback URL used by the browser bridge, for example `https://markitdown.neosparkx.com/auth/callback**`. Google OAuth must be enabled in the same Supabase project. The desktop app opens `https://markitdown.neosparkx.com/login?desktop=1...` in the system browser, the browser completes the Supabase auth exchange, then the app accepts only a state-matched callback through the registered Windows protocol. The app verifies the returned session with `supabase.auth.setSession()` and `getUser()` before allowing access to synced history.

The Electron app does not render the website landing page or credential forms. The website remains responsible for email and Google authentication; the desktop app only validates the returned Supabase session.
