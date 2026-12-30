# MarkItDown Studio

[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](LICENSE)
[![Microsoft Store](https://img.shields.io/badge/Microsoft%20Store-28K%2B%20Installs-0078D4?logo=windows)](https://apps.microsoft.com/detail/9MZ9NJWT1H7F)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-1K%2B%20Users%20%7C%205.0%E2%98%85-4285F4?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox%20Add--ons-v3.9.1-FF7139?logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/en-US/firefox/addon/markitdown/)
[![Edge Add-ons](https://img.shields.io/badge/Edge%20Add--ons-v3.9.1-0078D7?logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh)
[![Web App](https://img.shields.io/badge/Web-markitdown.neosparkx.com-FF6B00)](https://markitdown.neosparkx.com)

> **Privacy-first, local-first document-to-Markdown studio across Web, Windows Desktop (Electron + Python), and Browser Companion Extension (Manifest V3 / Firefox) — built for up to 93% LLM token savings.**

MarkItDown Studio transforms PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, EPUB, TXT/MD, scanned images (OCR), and audio files into clean, structured, token-efficient Markdown locally on your device — with zero mandatory cloud accounts or document uploads.

---

## Official Stores & Live Deployments

| Platform | Link | Verified Traction |
| --- | --- | --- |
| **Windows Desktop (Microsoft Store)** | [Install from Microsoft Store](https://apps.microsoft.com/detail/9MZ9NJWT1H7F) | **28,000+ installs**, **43K page views**, **65.42% conversion**, **99.30% install success rate** |
| **Chrome Web Store** | [MarkItDown Companion](https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp) | **1,000+ active users**, **5.0★ rating** (9 ratings) |
| **Firefox Add-ons** | [MarkItDown for Firefox](https://addons.mozilla.org/en-US/firefox/addon/markitdown/) | Companion Extension v3.9.1 |
| **Microsoft Edge Add-ons** | [MarkItDown Companion for Edge](https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh) | Companion Extension v3.9.1 |
| **Hosted Web App** | [markitdown.neosparkx.com](https://markitdown.neosparkx.com) | **13.4K GSC impressions**, **323 organic clicks** across **86+ countries** |

---

## Why MarkItDown Studio?

- **Up to 93% LLM token savings** — Convert bloated PDFs, office suites, HTML, and multi-turn AI chats into clean, normalized Markdown with line-wrap de-hyphenation, table preservation, and deterministic extraction coverage metrics.
- **100% local-first privacy** — Web conversions run directly in the browser via Web APIs and WASM (`pdfjs-dist`, `mammoth`, `xlsx`, `jszip`). Desktop conversions run locally through the bundled Python MarkItDown engine with optional Tesseract OCR and FFmpeg audio transcription.
- **Runs with zero credentials** — Clone, install, test, and build cleanly with no `.env` files, API keys, or cloud services required. Optional Clerk authentication can be enabled for custom cloud deployments.
- **Multi-language UI** — 10 supported locales (`en`, `es`, `pt`, `ko`, `vi`, `id`, `it`, `ru`, `de`, `pl`) verified by unit tests.
- **Neo-Brutalist interface** — Sharp high-contrast typography (`JetBrains Mono` / `Libre Franklin`), zero-clutter layout, instant copy/export.

---

## Architecture Overview

```text
markitdown-studio/
├── src/                               # React 19 + Vite + Tailwind web & desktop UI
│   ├── lib/
│   │   ├── converter.js               # Browser document-to-Markdown engine & PDF de-hyphenation
│   │   ├── extractionSummary.js       # Deterministic coverage, table, word & token counters
│   │   ├── i18n.js                    # 10-locale translation system
│   │   ├── api.js                     # Optional backend client (graceful offline OSS mode)
│   │   └── desktopAuth.js             # Electron/Web bridge helpers
│   ├── hooks/useAuth.jsx              # LocalAuthProvider default; optional Clerk WebAuthProvider
│   └── pages/                         # Landing, Converter, Docs, Format tools, Resources
├── electron/                          # Electron main & preload IPC bridge for Desktop app
├── python/                            # Local Microsoft MarkItDown worker (OCR, FFmpeg, extras)
├── MarkItDown Companion Extension/    # MV3 (Chrome/Edge) & Firefox extension v3.9.1
│   ├── content-scripts/               # Claude, ChatGPT, Gemini, DeepSeek & Grok integrations
│   ├── lib/                           # o200k_base token counter, prompts, exporters
│   └── manifest(.firefox).json        # Scoped, store-compliant permissions
└── scripts/                           # Extension encoding validator, packager & build utilities
```

### Companion Ecosystem Packages

- **[`markitdown-studio-core`](https://github.com/CaptAbrar/markitdown-studio-core)** — Standalone ESM core conversion engine, extraction summary analyzer, and Node.js CLI (`markitdown-studio`).
- **[`llm-context-handoff`](https://github.com/CaptAbrar/llm-context-handoff)** — Lightweight ESM token-budget analyzer, 70%/90% context-window threshold engine (Claude, ChatGPT, Gemini, DeepSeek, Grok), and deterministic Markdown session-handoff builder.

### Companion Extension (`v3.9.1`)

Located in `MarkItDown Companion Extension/`, supporting:
- **Claude**, **ChatGPT**, **Gemini**, **DeepSeek**, and **Grok**
- Live context-window token tracking (`o200k_base`)
- One-click conversation export to Markdown / DOCX / HTML / PDF
- UTF-8 / Chromium non-character validation (`npm run verify:extension`)

---

## Quick Start (Zero Credentials Required)

### Prerequisites
- **Node.js** 22+ (tested on Node 22 & 24)
- **npm** 10+
- *(Optional, Desktop Python worker only)* Python 3.11+ with `markitdown`

### Install, Test & Build

```bash
git clone https://github.com/CaptAbrar/markitdown-studio.git
cd markitdown-studio
npm install
npm test
npm run verify:extension
npm run build
```

### Development Server

```bash
npm run dev
```

Open `http://localhost:5173`. The app boots directly into **Local OSS Mode** with no `.env` file or authentication keys needed.

### Package the Browser Extension

```bash
npm run zip-extension
```

Outputs store-ready Chrome/Edge and Firefox archives to `dist-extension/`.

### Windows Desktop App (Electron)

```bash
npm run dev:electron
```

To configure optional cloud authentication for your own deployment, copy [`.env.example`](.env.example) to `.env.local` and supply your own `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_BASE_URL`.

---

## Governance & Community

- **[MAINTAINERS.md](MAINTAINERS.md)** — Project ownership and maintainer accounts
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — Development workflow, testing & PR expectations
- **[SECURITY.md](SECURITY.md)** — Vulnerability disclosure policy and privacy guarantees
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)** — Contributor Covenant community standards
- **[LICENSE](LICENSE)** — MIT License

---

## License

Copyright (c) 2026 **Sheikh Azwad Abrar Nabil** / **NeoSparkX**.  
Released under the [MIT License](LICENSE).
