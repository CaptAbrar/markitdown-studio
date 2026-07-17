# MarkItDown (Web Application)

**Sub Heading:** A privacy-first, serverless client-side document converter that instantly transforms local files into clean, LLM-ready Markdown text without external cloud uploads.

**Role:** Lead Developer, UI/UX Designer, Full Stack Developer  
**Tech Stack:** React 19, Vite, Tailwind CSS v4, Supabase, React Router v7, Mammoth.js, PDF.js (pdfjs-dist), SheetJS (XLSX), JSZip, GSAP  
**Platform:** Web Application (Document Converter Dashboard)  

## Overview
MarkItDown is a privacy-first web application designed to convert document formats like PDF, DOCX, PPTX, XLSX, CSV, HTML, XML, JSON, and EPUB into clean, structured Markdown. Built to satisfy the data input needs of modern Large Language Models (LLMs), it focuses on utility, data privacy, and a bold Neo-Brutalist design. All core parsing algorithms execute 100% locally in the user's browser, bypassing the need to upload files to external servers. An optional integration with Supabase provides persistent history tracking for premium accounts, while a seamless postMessage bridge securely connects the web app with the Companion Extension.

## The Problems and Solutions
**Problem:** 
- **Cloud-based File Exposure:** Uploading corporate documents or proprietary PDFs to external servers for conversion risks data leaks, violating compliance guidelines.
- **LLM Input Noise (Token Waste):** Raw document conversions often inject verbose HTML styles, empty table cells, layout grids, or duplicate line breaks, causing LLMs to waste valuable context window tokens.
- **Complex File Formats (EPUB, PPTX, XLSX):** Reading slides, multi-sheet spreadsheets, or packaged book volumes directly in the browser is traditionally slow and lacks structural mapping.

**Solution:** 
- **Client-Side Local Processing:** Implemented document parsing libraries (`pdfjs-dist` for PDF, `mammoth` for DOCX, `xlsx` for Excel, `jszip` for slide/EPUB contents) to execute entirely inside the client browser sandbox using Web Workers and local array buffers, ensuring zero server-side exposure.
- **Custom HTML-to-Markdown and Text Sanitization Pipeline:** Developed a rule-based parser that cleans metadata, merges fragmented layout lines, strips inline styling, formats multi-sheet tables with correct alignment, and outputs standard GFM (GitHub Flavored Markdown) to save up to 93% on token consumption.
- **Binary Archive and DOM Walking Parsers:** Created a slide extractor that reads the internal XML structure of slide objects using `jszip`, matching slide titles to headings, and an EPUB parser that traverses the `container.xml` spine list to compile chapters sequentially in Markdown.

## Key Features
- **100% Browser-Native Conversion Suite:** Direct drag-and-drop parsing of PDF, DOCX, XLSX, PPTX, CSV, JSON, XML, HTML, EPUB, and TXT files locally.
- **Advanced PDF Table Detection:** Evaluates Y-coordinate positions of text strings to dynamically reconstruct structured tables from PDF documents.
- **Interactive Token Estimation Sandbox:** A calculator on the landing page that estimates raw token sizes, clean Markdown token sizes, and dollar savings based on pricing models.
- **Supabase-Backed Conversion History:** Optional account sync that saves processed metadata (file size, page counts, processing speeds) and clean Markdown outputs in a PostgreSQL database under Row-Level Security (RLS).
- **One-Click LLM Export & Copy:** Actions to instantly copy Markdown code or deep-link redirect to popular AI interfaces (Claude, ChatGPT, Gemini) pre-filled with the converted text.
- **Neo-Brutalist Dashboard:** A bold, high-contrast, utility-first workspace characterized by stark borders, bright accents, and sharp corners.

## Design Philosophy
- **Aesthetics & Micro-interactions:** Stark borders, warm cream background (`#F4F4F0`), high-contrast colors, and zero border-radius (`border-radius: 0 !important` globally reset). Monospace metadata readouts (`JetBrains Mono`) are paired with bold geometric headings (`Libre Franklin`).
- **Engine Sandbox & Interactive Feedback:** An interactive simulator on the landing page showcases real-time token reduction and dollar savings.
- **Platform-Optimized Design:** Large drag-and-drop landing cards, structured file lists, and a modular side-by-side dashboard editor for checking converted text.

## Technical Highlights
- **Multi-Format Browser Parser System:** Uses modern Web APIs (DOMParser, ArrayBuffer, Web Workers) to handle heavy file operations asynchronously without crashing the main UI thread.
- **Mammoth Style-Mapping:** Configured Mammoth.js with custom style maps to enforce clean heading levels (`h1:fresh`, `h2:fresh`) during DOCX translation, eliminating unnecessary paragraph wrappers.
- **Wrangler & Cloudflare Pages Deployment:** Completely serverless web deployment integrated with Cloudflare Pages and Wrangler, allowing sub-second global delivery.

## Project Outcome
- Delivered a robust, high-fidelity local document converter that handles complex, multi-format parsing directly in the browser.
- Created a highly secure environment where corporate documents are processed with 100% confidentiality, resulting in widespread user trust.
- Reduced token overhead for AI prompt engineering by up to 93%, saving developers significant API call costs.

## What Makes it Different
Unlike server-reliant cloud converters, MarkItDown executes complex parsing pipelines (including ZIP decompression and tabular alignment) entirely in the client-side browser sandbox. It pairs functional processing with a striking Neo-Brutalist layout, turning a boring utility into a fast, premium, and visually engaging developer tool.

---

# MarkItDown Companion (Chrome Extension)

**Sub Heading:** A browser companion to sync markdown files, track real-time AI token usage, and locally export conversations from Claude, ChatGPT, Gemini, DeepSeek, and Grok.

**Role:** Lead Browser Extension Developer, Content Script Engineer, Security Architect  
**Tech Stack:** Vanilla JavaScript (ES6+), Chrome Extension APIs (Manifest V3), Tiktoken (O200k base token counting logic), Offscreen Documents (PDF generation), chrome.storage, CSS3  
**Platform:** Chrome Extension (Developer Tool / Companion Utility)  

## Overview
The MarkItDown Companion is a browser extension (Manifest V3) designed to bridge the user's live AI web conversations with their local Markdown editing workspace. It injects a floating control overlay and status badges directly into the interfaces of Claude, ChatGPT, Gemini, DeepSeek, and Grok. Users can track their session token usage in real time, extract fully formatted chat logs as clean Markdown or high-quality PDFs locally, and queue document payloads. Through a secure cross-origin bridge, the extension syncs queued items directly into the user's active MarkItDown web app workspace without intermediate database storage.

## The Problems and Solutions
**Problem:** 
- **Hard AI Platform Context Limits:** Users frequently hit context windows mid-conversation on Claude or ChatGPT without warning, resulting in memory loss or sluggish responses.
- **Fragmented AI Chat Logs:** Exporting conversations usually results in messy web scrapes containing avatars, timestamps, SVG buttons, and bad spacing.
- **Document Export Interruptions:** Generating PDF blobs or handling massive file downloads in background scripts can crash Manifest V3 service workers due to memory isolation or lack of DOM access.

**Solution:** 
- **Real-time Token Tracking & Warning Badges:** Integrated the `o200k_base` Tiktoken tokenizer script into the injected content script context. It actively monitors DOM mutations in chat bubbles, counts active tokens, updates the browser action badge icon with color-coded alerts (Yellow at 70% capacity, Red at 90% capacity), and warns the user before limits are reached.
- **Semantic DOM Scraper Engine:** Wrote platform-specific injectors (`claude.js`, `chatgpt.js`, etc.) that isolate chat container nodes, identify user prompts vs. assistant outputs, parse nested code blocks, and output structured Markdown.
- **Offscreen Documents & Background Sync:** Utilized Chrome's `offscreen` API to spin up a temporary headless document context that generates PDF files. Used the `chrome.downloads` API to save files directly, and a postMessage-driven content bridge to transmit stored chunks securely to `markitdown.neosparkx.com`.

## Key Features
- **Multi-Platform Injection Support:** Seamlessly attaches to Claude.ai, ChatGPT.com, Gemini.google.com, Chat.deepseek.com, and Grok.com.
- **Live Token Tracker Overlay:** Injected floating badges displaying current session token consumption, weekly limits, and token efficiency.
- **Handoff & Resume Snapshot Generator:** Generates automated markdown handoff prompts (Dev Projects, Study Sessions, Exam Prep) designed to catch a fresh AI session up on previous context with zero loss.
- **Local Storage File Queue:** Stores up to 50 exported chat logs or text snippets locally in `chrome.storage.local` with automatic 7-day expiration cleanup.
- **Cross-Origin Web App Bridge:** A secure communication script that establishes handshake channels between localhost/production web app and extension to sync queued files in one click.
- **Offscreen PDF Compilation:** In-browser compilation of chat records into printable PDFs using headless offscreen contexts.

## Design Philosophy
- **Aesthetics & Micro-interactions:** Extends the parent app's Neo-Brutalist design language. Floating overlays and status badges use monospace text (`JetBrains Mono`), stark black boxes, and vibrant warning/alert colors.
- **Overlay State Awareness:** Overlays slide cleanly out of view when the user is drafting prompts, minimizing interface clutter.
- **Privacy Alerts:** Local processing notifications confirm that data remains strictly on-device.

## Technical Highlights
- **Manifest V3 Service Worker Lifecycle:** Handled message passing, state sync, downloads, and offscreen context management within the strict constraints of service worker execution.
- **DOM Mutation Observation:** Leveraged `MutationObserver` to watch chat logs and dynamically update token counts as the AI assistant streams responses, maintaining performance without lagging the browser tab.
- **Secure Host Permissions:** Limited host requests strictly to official chat URLs and the core web app domain (`https://markitdown.neosparkx.com/*`) to guarantee privacy and security.

## Project Outcome
- Developed a highly reviewed, local-first developer tool that connects browser AI workflows with file systems.
- Allowed developers and students to effortlessly archive conversations, backup local notes, and continue heavy chat sessions across new tabs.
- Enabled active context tracking, preventing mid-chat lockouts and saving users context-limit headaches.

## What Makes it Different
Most exporters rely on remote servers or simple text copy-paste. The MarkItDown Companion compiles full, high-fidelity GFM logs and generates context handoff files completely locally. With built-in tokenizers and automatic context snapshots, it bridges the gap between active chat sessions and the MarkItDown web application workspace.
