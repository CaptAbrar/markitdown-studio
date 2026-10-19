import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { execSync } from 'child_process';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

console.log('--- Testing Headless Chromium Print-to-PDF Pagination & Footers ---');

const tmpDir = path.resolve('tmp_test_pdf');
if (!fs.existsSync(tmpDir)) {
  fs.mkdirSync(tmpDir, { recursive: true });
}

// Generate an HTML file replicating preview.html with the print layout table and repeating spacers
const previewCssPath = path.resolve('MarkItDown Companion Extension/preview/preview.css').replace(/\\/g, '/');

const testHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Deep Systems Architecture Masterclass</title>
  <link rel="stylesheet" href="file:///${previewCssPath}">
</head>
<body>
  <!-- Dedicated Print Header -->
  <div class="print-header" aria-hidden="true">
    <span class="print-header-title">Deep Systems Architecture Masterclass</span>
    <span class="print-header-date">10/19/2026</span>
  </div>

  <table class="print-layout-table">
    <thead>
      <tr>
        <td>
          <div class="print-header-spacer"></div>
        </td>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>
          <div id="chat-title-bar">
            <h2 id="chat-title">Deep Systems Architecture Masterclass</h2>
          </div>

          <main id="messages-container">
            <div class="turn-card">
              <div class="turn-body">
                <div class="turn-meta">
                  <span class="turn-role user">👤 You Asked</span>
                  <span class="turn-timestamp">10:00 AM</span>
                </div>
                <div class="turn-preview">
                  <p>Explain high-concurrency event loops, non-blocking I/O, and architectural tradeoffs.</p>
                </div>
              </div>
            </div>

            <div class="turn-card">
              <div class="turn-body">
                <div class="turn-meta">
                  <span class="turn-role assistant">
                    <img class="platform-icon-img turn-icon" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAASCAYAAABWzo5XAAAAMElEQVR42mNk+M9QDwMRgHEUjIJRMApGwagFox5CagAxbpZBMwoGwSgYBaNgpIIBAPn0D3H8b2hRAAAAAElFTkSuQmCC" width="18" height="18" alt="ChatGPT">
                    <span>ChatGPT</span>
                  </span>
                  <span class="turn-timestamp">10:01 AM</span>
                </div>
                <div class="turn-preview">
                  <p>High-concurrency systems rely on efficient operating system primitives like epoll (Linux), kqueue (macOS/BSD), and IOCP (Windows).</p>
                  
                  <table>
                    <thead>
                      <tr>
                        <th>OS Primitive</th>
                        <th>Architecture</th>
                        <th>Algorithmic Complexity</th>
                        <th>Notification Mechanism</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>epoll</td>
                        <td>Linux RB-tree + ready list</td>
                        <td>O(1) ready retrieval</td>
                        <td>Edge/Level triggered file descriptor events</td>
                      </tr>
                      <tr>
                        <td>kqueue</td>
                        <td>FreeBSD/Darwin filter matrix</td>
                        <td>O(1) kevent filter polling</td>
                        <td>Fine-grained EVFILT_READ/WRITE filters</td>
                      </tr>
                      <tr>
                        <td>IOCP</td>
                        <td>Windows completion port queue</td>
                        <td>O(1) thread pool dispatch</td>
                        <td>Asynchronous overlapped I/O completion packets</td>
                      </tr>
                    </tbody>
                  </table>

                  <h3>Front Stepped Twin-Island Geometry</h3>
                  <p>${'Event-driven architectures dissociate connection state from operating system threads. Rather than allocating 1MB stack space per TCP socket, an event multiplexer handles tens of thousands of active client file descriptors using a small pool of pinned worker threads. '.repeat(18)}</p>

                  <h3>Memory Segmentation & Addressing</h3>
                  <p>${'In protected mode, address translation passes through segment descriptor tables before paging units map linear addresses to physical frame numbers. The Global Descriptor Table (GDT) and Local Descriptor Table (LDT) store 8-byte descriptors defining base, limit, privilege levels, and access flags. '.repeat(16)}</p>
                </div>
              </div>
            </div>
          </main>
        </td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <td>
          <div class="print-footer-spacer"></div>
        </td>
      </tr>
    </tfoot>
  </table>

  <!-- Dedicated Print Footer -->
  <div class="print-footer" aria-hidden="true">
    <span class="print-footer-left">MarkItDown Companion</span>
    <span class="print-footer-center">Created by Abrar Nabil</span>
    <span class="print-footer-right">NeoSparkX</span>
  </div>
</body>
</html>`;

const htmlFilePath = path.join(tmpDir, 'test_export.html');
const pdfFilePath = path.join(tmpDir, 'test_export.pdf');

fs.writeFileSync(htmlFilePath, testHtml, 'utf8');

// Find Chromium or Edge executable on Windows
const possibleBrowsers = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
];

let browserPath = null;
for (const p of possibleBrowsers) {
  if (fs.existsSync(p)) {
    browserPath = p;
    break;
  }
}

if (!browserPath) {
  console.log('Skipping headless browser test: No Edge or Chrome executable found on standard paths.');
  process.exit(0);
}

console.log(`Using browser: ${browserPath}`);

const cmd = `"${browserPath}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfFilePath}" "${htmlFilePath}"`;
execSync(cmd, { stdio: 'pipe' });

assert.ok(fs.existsSync(pdfFilePath), 'PDF file must be generated');
const pdfBuffer = fs.readFileSync(pdfFilePath);
assert.ok(pdfBuffer.length > 5000, 'PDF file must be valid non-empty binary');

// Parse PDF with pdfjs-dist
const data = new Uint8Array(pdfBuffer);
const loadingTask = pdfjs.getDocument({ data });
const pdfDoc = await loadingTask.promise;

console.log(`Generated PDF page count: ${pdfDoc.numPages}`);
assert.ok(pdfDoc.numPages >= 2, 'Export must span at least 2 pages to verify intermediate page formatting');

for (let i = 1; i <= pdfDoc.numPages; i++) {
  const page = await pdfDoc.getPage(i);
  const textContent = await page.getTextContent();
  const pageText = textContent.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ');

  console.log(`\nPage ${i} text: [${pageText}]`);
  assert.ok(pageText.includes('MarkItDown Companion'), `Page ${i} must include "MarkItDown Companion"`);
  assert.ok(pageText.includes('Created by Abrar Nabil'), `Page ${i} must include "Created by Abrar Nabil"`);
  assert.ok(pageText.includes('NeoSparkX'), `Page ${i} must include "NeoSparkX"`);
  assert.ok(pageText.includes('Deep Systems Architecture Masterclass'), `Page ${i} must include header title`);
  assert.ok(!pageText.includes('chrome-extension://'), `Page ${i} must NOT include chrome-extension URL`);
  assert.ok(!pageText.includes('preview.html'), `Page ${i} must NOT include preview.html filename`);
  console.log(`  ✓ Page ${i}: Header and author/brand footer cleanly present without extension URL artifacts`);
}

// Clean up test files
try {
  fs.unlinkSync(htmlFilePath);
  fs.unlinkSync(pdfFilePath);
  fs.rmdirSync(tmpDir);
} catch (_cleanupErr) {
  // Ignore cleanup errors
}

console.log('\n>>> HEADLESS CHROMIUM PRINT-TO-PDF VERIFIED ACROSS ALL PAGES! <<<');
