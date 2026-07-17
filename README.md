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

Prerequisites for development:
- Node.js 18+
- Python 3.10+
- `python -m pip install "markitdown[all]"`

Run the desktop app with `npm run dev:electron`. Build a Windows installer with `npm run build:electron`.

In Supabase Auth URL configuration, allow both `markitdown://auth/callback` and the hosted callback URL used by the browser bridge, for example `https://markitdown.neosparkx.com/auth/callback**`. Google OAuth must be enabled in the same Supabase project. The desktop app opens `https://markitdown.neosparkx.com/login?desktop=1...` in the system browser, the browser completes the Supabase auth exchange, then the app accepts only a state-matched callback through the registered Windows protocol. The app verifies the returned session with `supabase.auth.setSession()` and `getUser()` before allowing access to synced history.

The Electron app does not render the website landing page or credential forms. The website remains responsible for email and Google authentication; the desktop app only validates the returned Supabase session.
