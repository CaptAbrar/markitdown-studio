<div align="center">

<img src="public/icon-512.png" width="88" alt="MarkItDown Studio Logo" />

# MarkItDown Studio

**Privacy-first, local-first document & AI chat to Markdown studio.**<br />
*Windows Desktop App · Browser Companion Extension · Web Workspace · Node.js CLI & SDK*

[![License: MIT](https://img.shields.io/badge/License-MIT-000000?style=flat-square)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/CaptAbrar/markitdown-studio/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/CaptAbrar/markitdown-studio/actions)
[![Token Savings](https://img.shields.io/badge/LLM%20Token%20Savings-Up%20to%2093%25-FF6B00?style=flat-square)](#why-markitdown-studio)
[![npm core](https://img.shields.io/npm/v/markitdown-studio-core?style=flat-square&color=CB3837&label=markitdown-studio-core)](https://www.npmjs.com/package/markitdown-studio-core)
[![npm handoff](https://img.shields.io/npm/v/llm-context-handoff?style=flat-square&color=CB3837&label=llm-context-handoff)](https://www.npmjs.com/package/llm-context-handoff)

</div>

---

## Install & Download

### Windows Desktop App (`v1.2.1`)

> Convert **PDF (including scanned OCR)**, **DOCX**, **PPTX**, **XLSX**, **Outlook `.msg`**, **ZIP archives**, **images**, and **audio** offline with bundled Microsoft MarkItDown, Tesseract OCR, and FFmpeg — **zero Python or pip setup required**.

<div align="center">

[![Get it on Microsoft Store](https://img.shields.io/badge/Microsoft%20Store-Install%20Desktop%20App%20(28K%2B)-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://apps.microsoft.com/detail/9MZ9NJWT1H7F)
[![Desktop Release v1.2.1](https://img.shields.io/badge/GitHub%20Release-v1.2.1%20%26%20Checksums-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/CaptAbrar/markitdown-studio/releases/tag/v1.2.1)
[![Open Web Studio](https://img.shields.io/badge/Web%20Studio-Try%20in%20Browser-FF6B00?style=for-the-badge&logo=googlechrome&logoColor=white)](https://markitdown.neosparkx.com)

<sub>Windows 10 &amp; 11 (x64) · Signed MSIX Auto-Updates · 99.30% Install Success Rate · 100% Local Processing</sub>

</div>

---

### Browser Companion Extensions (`v3.9.1`)

> Built for **Claude**, **ChatGPT**, **Gemini**, **DeepSeek**, and **Grok** — live `o200k_base` context-window tracking (`70%` / `90%` alerts), one-click export to **Markdown**, **DOCX**, **Retina PNG**, and **Vector PDF**, plus deterministic context-handoff snapshots.

<div align="center">

[![Chrome & Brave](https://img.shields.io/badge/Chrome%20%26%20Brave-1K%2B%20Users%20%7C%205.0%E2%98%85-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox-Add%20to%20Firefox-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/en-US/firefox/addon/markitdown/)
[![Microsoft Edge](https://img.shields.io/badge/Microsoft%20Edge-Get%20for%20Edge-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh)
[![Extension ZIP v3.9.1](https://img.shields.io/badge/GitHub%20Release-ZIP%20v3.9.1-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/CaptAbrar/markitdown-studio/releases/tag/extension-v3.9.1)

<sub>Manifest V3 (Chrome / Brave / Edge) &amp; WebExtension (Firefox) · Local-Only Data · Verified Publisher</sub>

</div>

---

### Developer CLI & npm Packages

Use the extraction and context-handoff engines directly in Node.js, CI pipelines, and browser apps:

```bash
# Convert HTML, CSV, JSON, XML, TXT, or Markdown with token-savings report
npx markitdown-studio report.html --summary

# Install both standalone MIT packages
npm install markitdown-studio-core llm-context-handoff
```

- **[`markitdown-studio-core`](https://www.npmjs.com/package/markitdown-studio-core)** ([GitHub](https://github.com/CaptAbrar/markitdown-studio-core)) — Standalone ESM converter engine, extraction summary analyzer, and Node.js CLI.
- **[`llm-context-handoff`](https://www.npmjs.com/package/llm-context-handoff)** ([GitHub](https://github.com/CaptAbrar/llm-context-handoff)) — Lightweight LLM token-budget analyzer, warning thresholds (`70%` / `90%`), and Markdown session-handoff generator.

---

## Choose Your Edition

| Edition | Best For | Formats & Capabilities | Offline? | Get It |
| --- | --- | --- | --- | --- |
| **Web Studio** | Instant zero-install conversions on any OS | PDF, DOCX, PPTX, XLSX, CSV, JSON, XML, HTML, EPUB, TXT/MD | Yes (in-browser) | [markitdown.neosparkx.com](https://markitdown.neosparkx.com) |
| **Windows Desktop** | Heavy batch jobs, scans & audio | Everything above + **Tesseract OCR**, **FFmpeg audio**, **Outlook `.msg`**, **ZIP archives** | Yes (native engine) | [Microsoft Store](https://apps.microsoft.com/detail/9MZ9NJWT1H7F) · [v1.2.1](https://github.com/CaptAbrar/markitdown-studio/releases/tag/v1.2.1) |
| **Companion Extension** | Archiving & managing live AI chats | Claude, ChatGPT, Gemini, DeepSeek, Grok → `.md`, `.docx`, PNG, Vector PDF + token alerts | Yes (local storage) | [Chrome](https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp) · [Firefox](https://addons.mozilla.org/en-US/firefox/addon/markitdown/) · [Edge](https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh) |
| **CLI & npm SDK** | Automation, RAG pipelines & custom apps | Programmatic ESM API + TypeScript `.d.ts` + CLI token-delta reporting | Yes (Node.js) | [npm core](https://www.npmjs.com/package/markitdown-studio-core) · [npm handoff](https://www.npmjs.com/package/llm-context-handoff) |

---

## Verified Reach & Adoption

| Channel | Link | Verified Metrics (Last 3 Months) |
| --- | --- | --- |
| **Microsoft Store** (`Markitdown desktop`) | [9MZ9NJWT1H7F](https://apps.microsoft.com/detail/9MZ9NJWT1H7F) | **28,000+ installs** · **43K page views** · **65.42% conversion** · **99.30% install success** |
| **Chrome Web Store** (`MarkItDown Companion`) | [Store Listing](https://chromewebstore.google.com/detail/markitdown-companion/ieefjgpkigjbojkmgffpkhcglampfgcp) | **1,000+ active users** · **5.0★ rating** (9 ratings) |
| **Firefox & Edge Add-ons** | [Firefox](https://addons.mozilla.org/en-US/firefox/addon/markitdown/) · [Edge](https://microsoftedge.microsoft.com/addons/detail/markitdown-companion/floejnplkjppenoagkdekfhgnjbepooh) | Cross-browser Companion Extension `v3.9.1` |
| **Web Workspace** | [markitdown.neosparkx.com](https://markitdown.neosparkx.com) | **13.4K Google Search impressions** · **323 clicks** · **86+ countries** |

---

## Why MarkItDown Studio?

- **Up to 93% LLM token savings** — Convert bloated PDFs, office suites, HTML, and multi-turn AI chats into clean, normalized Markdown with line-wrap de-hyphenation, table preservation, and deterministic extraction coverage metrics.
- **100% local-first privacy** — Web conversions run directly in the browser via Web APIs and WASM (`pdfjs-dist`, `mammoth`, `xlsx`, `jszip`). Desktop conversions run locally through the bundled Python MarkItDown engine with optional Tesseract OCR and FFmpeg audio transcription.
- **Runs with zero credentials** — Clone, install, test, and build cleanly with no `.env` files, API keys, or cloud services required. Optional Clerk authentication can be enabled for custom cloud deployments.
- **Multi-language UI** — 10 supported locales (`en`, `es`, `pt`, `ko`, `vi`, `id`, `it`, `ru`, `de`, `pl`) verified by automated parity tests.
- **Neo-Brutalist interface** — Sharp high-contrast typography (`JetBrains Mono` / `Libre Franklin`), zero-clutter layout, instant copy/export, and a global open-source announcement bar across every page.

---

## Architecture Overview

```text
markitdown-studio/
├── src/                               # React 19 + Vite + Tailwind web & desktop UI
│   ├── components/
│   │   ├── OpenSourceNewsflashBanner.jsx  # Site-wide MIT open-source announcement bar
│   │   ├── ExtensionTickerBar.jsx         # Browser-aware companion extension bar
│   │   └── ...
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
