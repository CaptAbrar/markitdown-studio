# ⬛ MARKITDOWN

> **A Neo-Brutalist web application for converting documents into clean, structured Markdown.**

MarkItDown is a privacy-first, client-side document converter that allows you to transform your PDF, DOCX, and PPTX files into Markdown text instantly. Designed with raw utility and a bold Neo-Brutalist aesthetic, it prioritizes speed, efficiency, and data security. 

All file processing happens locally in your browser — your documents are never uploaded to any external servers.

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
  - `mammoth.js` — DOCX to HTML/Markdown conversion
  - `pdfjs-dist` — PDF text extraction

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
