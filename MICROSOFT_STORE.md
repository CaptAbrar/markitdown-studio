# Microsoft Store Submission & Listing — Markitdown desktop

> Complete submission package, MSIX build instructions, Store assets, and copy-paste Partner Center form values for **Markitdown desktop**.

---

## 1. Product Identity & MSIX Package

**Target Package File:** `release/MarkItDown-1.0.0-x64.msix`  
**Build Command:** `npm run build:msix` (runs `scripts/build-msix.mjs`)

| Manifest / Partner Center Field | Exact Value |
|---|---|
| **Reserved Product Name** | `Markitdown desktop` |
| **Store ID** | `9MZ9NJWT1H7F` |
| **Store Deep Link** | `ms-windows-store://pdp/?productid=9MZ9NJWT1H7F` |
| **Web Store URL** | `https://apps.microsoft.com/detail/9MZ9NJWT1H7F` |
| **Package/Identity/Name** | `NeoSparkX.Markitdowndesktop` |
| **Package/Identity/Publisher** | `CN=DFBB08CE-EBCC-4045-96A4-05CEDB00F2BD` |
| **Package/Properties/PublisherDisplayName** | `NeoSparkX` |
| **Package/Properties/DisplayName** | `Markitdown desktop` |
| **Package Family Name (PFN)** | `NeoSparkX.Markitdowndesktop_35ptbac4rf4r8` |
| **Package SID** | `S-1-15-2-3180055284-3260844791-3267654332-812183826-2529970257-4096749020-4290950454` |
| **Version** | `1.0.0.0` |
| **Architecture** | `x64` |
| **TargetDeviceFamily** | `Windows.Desktop` (`MinVersion="10.0.17763.0"`, `MaxVersionTested="10.0.26100.0"`) |
| **Protocol URI** | `markitdown://` (`uap:Protocol Name="markitdown"`) |
| **Signing Status** | Unsigned (`AppX is not signed` — Microsoft Store signs upon ingestion) |

### Optional Local WACK Check (Windows App Certification Kit)

Before uploading, you may optionally test the MSIX locally with WACK from an elevated Command Prompt (note: local WACK installation requires signing a temporary copy with a trusted self-signed test cert, whereas the unsigned `release/MarkItDown-1.0.0-x64.msix` is what you upload to Partner Center):

```powershell
"C:\Program Files (x86)\Windows Kits\10\App Certification Kit\appcert.exe" reset
```

---

## 2. Store Listing — English (United States)

*(Matches every field in the Microsoft Partner Center **Store listing** form)*

### Product name *
- **Current Reserved Name (active in manifest):** `Markitdown desktop`
- **Recommended SEO Upgrade (Partner Center):** `MarkItDown Desktop` *(or keyword-rich: `MarkItDown Desktop: PDF & OCR to Markdown`)*

> **How to upgrade the Google Search title on `apps.microsoft.com`:**
> 1. In Partner Center, open **Product management → Manage app names → Reserve more names** and reserve the updated product name (e.g., `MarkItDown Desktop` or `MarkItDown Desktop: PDF & OCR to Markdown`).
> 2. Select the newly reserved name under **Store listings → English (United States) → Product name** and publish a listing update.
> 3. **Important:** Only update `build.appx.displayName` in `package.json` *after* the new name is reserved in Partner Center (Partner Center rejects MSIX uploads whose `Properties/DisplayName` does not match an already-reserved product name).
> 4. Note: Microsoft hardcodes `- Free download and install on Windows | Microsoft Store` as the `<title>` suffix for every free app on `apps.microsoft.com`; only the Product name prefix and opening Description snippet are customizable.

### Short description
*(Max 270 characters — used on Microsoft Store cards and previews)*

```text
Convert PDF, Word, Excel, PowerPoint, Outlook MSG, ZIP, scanned images (offline OCR), and audio into clean Markdown locally on Windows 10 & 11 — zero cloud uploads or Python setup.
```

### Description *
*(Plain text, ready to paste verbatim — first ~160 characters double as the Google SERP meta description for `apps.microsoft.com/detail/9MZ9NJWT1H7F`)*

```text
MarkItDown Desktop converts PDF, Word, Excel, PowerPoint, Outlook MSG, ZIP, scanned images (offline OCR), and audio into clean Markdown locally on Windows 10 & 11 — built for AI workflows, RAG pipelines, and LLM prompts with zero cloud uploads or Python setup.

Built as the Windows desktop companion to MarkItDown (markitdown.neosparkx.com), the app bundles the official Microsoft MarkItDown Python engine together with local Tesseract OCR and FFmpeg/FFprobe media helpers so everything works out of the box with no separate Python, pip, Tesseract, or FFmpeg setup required.

KEY CAPABILITIES
• Broad Local Format Support: Convert PDF, DOCX, PPTX, XLSX, XLS, CSV, JSON, XML, HTML, TXT, Markdown, EPUB, ZIP archives, Outlook MSG emails, images (JPG, JPEG, PNG, GIF, BMP, TIFF, WebP), and audio files (MP3, WAV, M4A).
• Built-In Local OCR: Extract readable text from scanned documents and standalone images using bundled Tesseract OCR — completely offline with no API keys required.
• Bundled Media Tooling: Includes FFmpeg and FFprobe for audio and media-assisted conversion workflows.
• Multi-File Batch Processing: Drag and drop multiple files at once or use the native Windows file picker, then copy results, download individual .md files, or export everything together as a ZIP archive.
• Privacy-First Execution: Your raw source files stay on your Windows machine during conversion.
• Synced Account & History: Sign in securely through your system browser (markitdown://auth/callback) using the same MarkItDown account as the web app to keep your conversion history accessible across desktop and web.

Whether you are preparing clean context for ChatGPT, Claude, or Gemini, archiving Outlook messages, or extracting text from scans, MarkItDown Desktop gives you a fast, high-contrast desktop workspace with zero external runtime setup.
```

### What's new in this version
```text
Initial Microsoft Store release (v1.0.0):
• Bundled Microsoft MarkItDown local conversion worker (no Python installation required)
• Built-in Tesseract OCR for local image-to-Markdown extraction
• Bundled FFmpeg and FFprobe support for audio workflows
• Multi-file drag-and-drop, native Windows file picker, single .md export, and batch ZIP export
• Secure browser-based sign-in with markitdown:// session handoff and synced conversion history
```

### Product features
*(Add up to 20 features, max 200 characters each — 10 ready below)*

1. `Convert PDF, DOCX, PPTX, XLSX/XLS, CSV, JSON, XML, HTML, EPUB, and TXT/MD to clean Markdown`
2. `Bundled Microsoft MarkItDown engine — no separate Python or pip installation required`
3. `Built-in local Tesseract OCR for JPG, PNG, GIF, BMP, TIFF, and WebP images with no API key`
4. `Convert Outlook MSG emails, ZIP archives, and MP3, WAV, or M4A audio files locally`
5. `Includes pre-packaged FFmpeg and FFprobe media helpers out of the box`
6. `Raw source files stay local on your Windows PC during conversion`
7. `Batch select or drag-and-drop multiple files and export all outputs as a single ZIP`
8. `Secure browser authentication handoff via markitdown:// with session state validation`
9. `Synced conversion history and Markdown outputs across Windows desktop and web`
10. `High-contrast Neo-Brutalist workspace with built-in Markdown preview and one-click copy`

---

### Screenshots (at least one required) *

All 5 Desktop screenshots are `1920 × 1080` PNGs ready in `store-listing/microsoft-store/screenshots/`:

| Order | File Path | Caption (<= 200 chars, optional) |
|---|---|---|
| 1 | `store-listing/microsoft-store/screenshots/screenshot-1-converter-workspace.png` | `Ready-to-use desktop workspace with bundled MarkItDown engine, local Tesseract OCR, and FFmpeg.` |
| 2 | `store-listing/microsoft-store/screenshots/screenshot-2-queued-files.png` | `Queue multiple documents, Outlook MSG emails, and images at once for local batch conversion.` |
| 3 | `store-listing/microsoft-store/screenshots/screenshot-3-conversion-results.png` | `Inspect clean structured Markdown output, copy with one click, or export all files as a ZIP.` |
| 4 | `store-listing/microsoft-store/screenshots/screenshot-4-history-archive.png` | `Access synced conversion history across your Windows desktop app and web account.` |
| 5 | `store-listing/microsoft-store/screenshots/screenshot-5-browser-signin.png` | `Sign in safely through your system browser with state-validated markitdown:// session handoff.` |

---

### Store logos

Ready in `store-listing/microsoft-store/logos/`:

| Partner Center Slot | File Path | Dimensions |
|---|---|---|
| **App tile icon (300 × 300)** | `store-listing/microsoft-store/logos/app-tile-icon-300x300.png` | `300 × 300` PNG |
| **1:1 Box art (1080 × 1080)** | `store-listing/microsoft-store/logos/box-art-1080x1080.png` | `1080 × 1080` PNG |

*(The MSIX package also embeds full scaled icon & tile sets in `build/appx/` with `resources.pri`.)*

---

### Store Display / Promotional Images (Optional)

Ready in `store-listing/microsoft-store/promotional/` (clean brand visuals with no baked-in title text, compliant with Microsoft Store featuring rules):

| Aspect Ratio / Slot | File Path | Dimensions |
|---|---|---|
| **16:9 Super Hero / Store Top Backdrop** | `store-listing/microsoft-store/promotional/display-16x9-1920x1080.png` | `1920 × 1080` PNG |
| **2:3 Poster Art** | `store-listing/microsoft-store/promotional/display-2x3-1440x2160.png` | `1440 × 2160` PNG |
| **1:1 Promotional Art** | `store-listing/microsoft-store/promotional/display-1x1-1080x1080.png` | `1080 × 1080` PNG |

---

### Additional Information

- **Keywords** *(max 7, max 30 chars each)*:
  1. `markdown converter`
  2. `pdf to markdown`
  3. `document converter`
  4. `ocr to markdown`
  5. `markitdown`
  6. `llm markdown`
  7. `file converter`

- **Copyright and trademark info**:
  ```text
  Copyright © 2026 NeoSparkX. All rights reserved.
  ```

- **Additional license terms**:
  ```text
  Use of Markitdown desktop is governed by the NeoSparkX Terms of Service: https://markitdown.neosparkx.com/terms

  This application bundles open-source components including Microsoft MarkItDown (MIT License), Tesseract OCR (Apache License 2.0), and FFmpeg/FFprobe (GNU GPL v3). Full open-source license texts are included within the installed application resources directory.
  ```

- **Developed by**:
  ```text
  NeoSparkX
  ```

---

## 3. Other Required Partner Center Sections

### Pricing and availability
- **Price:** Free
- **Markets:** All markets (or desired regions)
- **Visibility:** Public — Make this product available and discoverable in the Store
- **Device families:** Check **Windows Desktop** ONLY (uncheck Xbox, HoloLens, Mobile, Surface Hub so Xbox assets are not required)

### Properties
- **Category:** `Utilities & tools` *(Subcategory: `File managers` or leave blank; secondary if offered: `Developer tools`)*
- **Privacy policy URL:** `https://markitdown.neosparkx.com/privacy`
- **Website:** `https://markitdown.neosparkx.com`
- **Support contact info:** `support@neosparkx.com` (Support URL: `https://markitdown.neosparkx.com/docs`)
- **System requirements (Minimum):**
  - OS: Windows 10 version 1809 (build `17763.0`) or higher / Windows 11
  - Architecture: x64
  - Memory: 2 GB RAM (4 GB recommended)
- **Product declarations:** App requires access to user-selected local files via Windows file picker / drag-and-drop; raw files are processed locally on-device.

### Age ratings
- Complete the IARC questionnaire as a **Utility / Document Converter** app with no adult content, violence, gambling, user-to-user messaging, or location tracking → **Everyone (IARC 3+ / PEGI 3)**.

### Submission options *(CRITICAL for Electron MSIX submissions)*

1. **Restricted Capability Justification (`runFullTrust`)**:
   *(Paste into the Restricted Capabilities prompt when submitting)*
   ```text
   Markitdown desktop is an Electron-based Windows desktop utility that converts user-selected local documents, archives, images, and audio files into Markdown entirely on the user's PC. It requires the runFullTrust capability to launch its bundled local conversion worker (markitdown_worker.exe), local Tesseract OCR binary (tesseract.exe), and FFmpeg media helper binaries (ffmpeg.exe / ffprobe.exe) packaged in the app resources, and to read user-selected files chosen via the Windows file picker or drag-and-drop.
   ```

2. **Notes for certification**:
   *(Update the placeholder test account line before submitting!)*
   ```text
   Thank you for reviewing Markitdown desktop.

   HOW TO TEST:
   1. Launch Markitdown desktop. On the initial split-screen sign-in page, click "CONTINUE IN BROWSER".
   2. Your default browser opens https://markitdown.neosparkx.com/login?desktop=1...
   3. Sign in with the reviewer test account below:
      - Email: <CREATE AND INSERT A DEDICATED TEST ACCOUNT EMAIL HERE>
      - Password: <INSERT TEST ACCOUNT PASSWORD HERE>
   4. After sign-in completes, the browser automatically redirects via the registered markitdown://auth/callback protocol back into the desktop app.
   5. Once inside the workspace, drag and drop any sample file (such as .pdf, .docx, .txt, .png, or .msg) or click "SELECT FILE", then click "CONVERT TO MARKDOWN".
   6. All conversions run locally on the Windows machine using the bundled MarkItDown executable, Tesseract OCR, and FFmpeg tools with zero raw file uploads. History metadata syncs to the signed-in account under the "HISTORY" tab.
   ```
