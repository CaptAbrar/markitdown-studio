# Chrome Web Store Listing — MarkItDown Companion

> Last Updated: 2026-06-02

## Store Listing

**Extension Name**
MarkItDown Companion

**Short Description**
Sync markdown files, track AI token usage, and export chats from Claude, ChatGPT & Gemini locally.

**Detailed Description**
MarkItDown Companion is the official browser extension for the MarkItDown web application, designed to bridge your AI conversations with your markdown workflow.

Key Features:
- Seamlessly export your entire chat history from Claude, ChatGPT, and Gemini into clean, perfectly formatted Markdown or high-quality PDFs.
- Live token tracking indicators for AI platforms so you know exactly when you're hitting context limits.
- Save extracted snippets and markdown files directly to your MarkItDown instance with a single click.
- Automatic context snapshots to easily hand off long conversations to fresh AI sessions.

How to Use:
1. Install the extension and visit Claude, ChatGPT, or Gemini.
2. A small token tracker badge and an "Export" floating menu will appear in the UI.
3. Click Export to download the conversation as Markdown/PDF, or select "Save to Extension" to queue it.
4. Visit markitdown.neosparkx.com to sync your queued files directly into your workspace.

Privacy & Permissions:
This extension operates entirely locally. It does not use external APIs or analytics, and your chat data never leaves your device unless you explicitly sync it to your own MarkItDown workspace.

Support & Feedback:
If you encounter any issues, please reach out to support@neosparkx.com.

**Category**
Developer Tools

**Single Purpose**
A companion utility to extract, format, and sync AI conversations with the MarkItDown web application.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ⬜ Not created | |
| Screenshot 1 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 3 | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile | 440×280 | ⬜ Not created | |

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| storage | permissions | Required to save token usage metrics and files pending transfer locally on the user's device. |
| tabs | permissions | Required to identify the active AI platform tab so the background script can coordinate with the content script. |
| downloads | permissions | Required to save the exported Markdown and PDF files directly to the user's local downloads folder without prompt interruptions. |
| offscreen | permissions | Required to create a temporary offscreen document for generating PDF blob URLs without interrupting the user's active browsing session. |
| https://claude.ai/* | host_permissions | Required to inject the export and token counting scripts onto the Claude interface. |
| https://chatgpt.com/* | host_permissions | Required to inject the export and token counting scripts onto the ChatGPT interface. |
| https://gemini.google.com/* | host_permissions | Required to inject the export and token counting scripts onto the Gemini interface. |
| https://markitdown.neosparkx.com/* | host_permissions | Required to inject the webapp bridge script to securely sync saved files into the MarkItDown web application. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | | No |
| Health info | No | No | | No |
| Financial info | No | No | | No |
| Authentication info | No | No | | No |
| Personal communications | Yes | No | To extract chat history for export to Markdown/PDF files locally. | No |
| Location | No | No | | No |
| Web history | No | No | | No |
| User activity | Yes | No | To track token usage across AI platforms. | No |
| Website content | Yes | No | To scrape and format the chat bubbles. | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**
https://markitdown.neosparkx.com/privacy

## Developer Info

**Publisher Name**
NeoSparkX

**Contact Email**
support@neosparkx.com
