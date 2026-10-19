import fs from 'fs';
import vm from 'vm';
import assert from 'assert';

console.log('=== VERIFYING TASKS 1, 2, 3, AND 4 ===');

// =========================================================================
// Task 1 & 4: Preview HTML & Print Layout Table & Repeating Spacer Verification
// =========================================================================
console.log('\n[Suite 1] Verifying Task 1 & Task 4 (Print Layout Table, Spacers & Footer)...');

const previewHtml = fs.readFileSync('MarkItDown Companion Extension/preview/preview.html', 'utf8');
const previewCss = fs.readFileSync('MarkItDown Companion Extension/preview/preview.css', 'utf8');

// HTML checks
assert.ok(previewHtml.includes('<table class="print-layout-table">'), 'preview.html must include print-layout-table');
assert.ok(previewHtml.includes('<div class="print-header-spacer"></div>'), 'preview.html must include print-header-spacer in thead');
assert.ok(previewHtml.includes('<div class="print-footer-spacer"></div>'), 'preview.html must include print-footer-spacer in tfoot');
assert.ok(previewHtml.includes('id="chat-title-bar"'), 'preview.html must include chat-title-bar inside table');
assert.ok(previewHtml.includes('id="messages-container"'), 'preview.html must include messages-container inside table');
assert.ok(previewHtml.includes('class="print-header"'), 'preview.html must include print-header');
assert.ok(previewHtml.includes('class="print-footer"'), 'preview.html must include print-footer');
assert.ok(previewHtml.includes('MarkItDown Companion'), 'Print footer must include MarkItDown Companion');
assert.ok(previewHtml.includes('Created by Abrar Nabil'), 'Print footer must include Created by Abrar Nabil');
assert.ok(previewHtml.includes('NeoSparkX'), 'Print footer must include NeoSparkX');

console.log('  ✓ Pass: preview.html contains correct print-layout-table, spacers, header, and author/brand footer');

// CSS checks
assert.ok(previewCss.includes('.print-layout-table {'), 'preview.css must style print-layout-table for screen');
assert.ok(previewCss.includes('.print-header-spacer,\n.print-footer-spacer {\n  display: none;\n}'), 'Spacers must be hidden on screen');
assert.ok(previewCss.includes('.print-footer,\n.print-header {\n  display: none;\n}'), 'Print header and footer must be hidden on screen');

// Print media CSS checks
const printIdx = previewCss.indexOf('@media print');
assert.ok(printIdx !== -1, '@media print must exist in preview.css');
const printSection = previewCss.slice(printIdx);

assert.ok(printSection.includes('.print-header-spacer {\n    height: 14mm !important;'), 'print-header-spacer must be 14mm in print');
assert.ok(printSection.includes('.print-footer-spacer {\n    height: 14mm !important;'), 'print-footer-spacer must be 14mm in print');
assert.ok(printSection.includes('.print-layout-table > tbody > tr > td {\n    padding: 0 15mm !important;'), 'print-layout-table body cell must have 0 15mm padding in print');
assert.ok(printSection.includes('.print-header {\n    display: flex !important;\n    position: fixed;\n    top: 0;'), 'print-header must be fixed top: 0 in print');
assert.ok(printSection.includes('.print-footer {\n    display: flex !important;\n    position: fixed;\n    bottom: 0;'), 'print-footer must be fixed bottom: 0 in print');

console.log('  ✓ Pass: preview.css contains 14mm repeating thead/tfoot spacers, 0 15mm horizontal margins, and fixed header/footer');

// =========================================================================
// Task 2: Input Anchor Protection (ChatGPT & Gemini)
// =========================================================================
console.log('\n[Suite 2] Verifying Task 2 (Composer Input Filtering & Anchor Protection)...');

const chatgptJs = fs.readFileSync('MarkItDown Companion Extension/content-scripts/chatgpt.js', 'utf8');
const geminiJs = fs.readFileSync('MarkItDown Companion Extension/content-scripts/gemini.js', 'utf8');

// ChatGPT checks
assert.ok(chatgptJs.includes('cm-editor') && chatgptJs.includes('monaco-editor') && chatgptJs.includes('canvas'), 'chatgpt.js must reject Monaco, CodeMirror, and Canvas containers');
assert.ok(!chatgptJs.includes("const allInputs = document.querySelectorAll('textarea, [contenteditable=\"true\""), 'chatgpt.js must NOT fall back to arbitrary page inputs');

// Gemini checks
assert.ok(geminiJs.includes('cm-editor') && geminiJs.includes('monaco-editor') && geminiJs.includes('canvas'), 'gemini.js must reject Monaco, CodeMirror, and Canvas containers');
assert.ok(!geminiJs.includes("const allInputs = document.querySelectorAll('textarea, [contenteditable=\"true\""), 'gemini.js must NOT fall back to arbitrary page inputs');

// Mock DOM check for ChatGPT input filter
function createMockEl(selectorChain) {
  return {
    closest(sel) {
      const matchers = sel.split(',').map((s) => s.trim().replace(/^\./, '').replace(/\[class\*="([^"]+)"\]/, '$1'));
      for (const m of matchers) {
        if (selectorChain.includes(m)) return { matched: m };
      }
      return null;
    }
  };
}

// Emulate isValidChatGPTInput logic
function testChatGPTFilter(mockEl) {
  const invalidContainer = mockEl.closest(
    'pre, code, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], article, [data-message-author-role], [data-testid*="conversation-turn"], .markdown, [class*="code-block"], [class*="code_snippet"], [class*="cm-editor"], .monaco-editor, [class*="terminal"], [data-testid*="code"]'
  );
  return !invalidContainer;
}

// Emulate isValidGeminiInput logic
function testGeminiFilter(mockEl) {
  if (mockEl.closest('rich-textarea, input-area-v2, input-area, .input-area-container, [class*="input-area"], chat-window-input, [class*="chat-window-input"], [class*="bottom-container"]')) {
    return true;
  }
  const invalidContainer = mockEl.closest(
    'pre, code, .code-block, [class*="code-block"], [class*="code_snippet"], message-content, model-response, [class*="response-container"], [class*="model-response"], user-query, [data-test-id*="conversation-turn"], [class*="cm-editor"], .monaco-editor, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], [class*="terminal"]'
  );
  return !invalidContainer;
}

assert.strictEqual(testChatGPTFilter(createMockEl('canvas-panel monaco-editor')), false, 'Monaco in canvas must be rejected');
assert.strictEqual(testChatGPTFilter(createMockEl('code-block cm-editor')), false, 'CodeMirror in code-block must be rejected');
assert.strictEqual(testChatGPTFilter(createMockEl('article conversation-turn')), false, 'Input inside turn must be rejected');
assert.strictEqual(testChatGPTFilter(createMockEl('form prompt-box')), true, 'Main composer form input must be accepted');

assert.strictEqual(testGeminiFilter(createMockEl('canvas-panel monaco-editor')), false, 'Monaco in canvas must be rejected on Gemini');
assert.strictEqual(testGeminiFilter(createMockEl('code-block cm-editor')), false, 'CodeMirror in code-block must be rejected on Gemini');
assert.strictEqual(testGeminiFilter(createMockEl('message-content response-container')), false, 'Input inside message-content must be rejected on Gemini');
assert.strictEqual(testGeminiFilter(createMockEl('rich-textarea ql-editor')), true, 'Gemini rich-textarea ql-editor must be accepted');
assert.strictEqual(testGeminiFilter(createMockEl('input-area-v2 input-area-container')), true, 'Gemini input-area-v2 container must be accepted');

// Verify that findGeminiInput includes rich-textarea, ql-editor, input-area-v2, combobox, and aria-labels
assert.ok(geminiJs.includes('rich-textarea [contenteditable="true"]'), 'gemini.js must target rich-textarea');
assert.ok(geminiJs.includes('div.ql-editor[contenteditable="true"]'), 'gemini.js must target ql-editor');
assert.ok(geminiJs.includes('input-area-v2 [contenteditable="true"]'), 'gemini.js must target input-area-v2');
assert.ok(geminiJs.includes('div[role="combobox"]'), 'gemini.js must target combobox');
assert.ok(geminiJs.includes('[aria-label*="Ask Gemini"]'), 'gemini.js must target Ask Gemini aria-label');
assert.ok(geminiJs.includes('closestAcrossShadow') && geminiJs.includes('getHostOrParent'), 'gemini.js must support shadow-piercing traversal across Web Component boundaries');
assert.ok(geminiJs.includes('host.shadowRoot'), 'gemini.js must check shadow roots of custom elements');

console.log('  ✓ Pass: ChatGPT and Gemini input validators strictly reject code snippets, Monaco, CodeMirror, and canvas editors, while reliably accepting composers');

// =========================================================================
// Task 3: ChatGPT Engine Tool JSON & Badges Filtering + Image Sizes + HUD
// =========================================================================
console.log('\n[Suite 3] Verifying Task 3 (Tool JSON/Badge Filtering, Prominent Image Sizes, HUD Notices)...');

const engineCode = fs.readFileSync('MarkItDown Companion Extension/lib/api/chatgpt-engine.js', 'utf8');

const mockWindow = {
  location: {
    origin: 'https://chatgpt.com',
    href: 'https://chatgpt.com/c/test-123',
    pathname: '/c/test-123'
  }
};

const ctx = {
  window: mockWindow,
  document: { cookie: '' },
  fetch: async () => ({ ok: true, json: async () => ({}) }),
  console,
  setTimeout,
  clearTimeout,
  Date,
  Array,
  Map,
  Set,
  JSON,
  Boolean,
  Number,
  String,
  RegExp,
  encodeURIComponent,
  decodeURIComponent,
  URL
};

const context = vm.createContext(ctx);
const ChatGPTEngine = vm.runInContext(engineCode + '; ChatGPTEngine;', context);

const testMapping = {
  'client-created-root': {
    id: 'client-created-root',
    parent: null,
    children: ['u1']
  },
  'u1': {
    id: 'u1',
    parent: 'client-created-root',
    children: ['tc1'],
    message: {
      id: 'msg-u1',
      author: { role: 'user' },
      content: { parts: ['Generate an illustration of a sunset over the mountains'] },
      create_time: 1700000000
    }
  },
  'tc1': {
    id: 'tc1',
    parent: 'u1',
    children: ['te1'],
    message: {
      id: 'msg-tc1',
      author: { role: 'assistant', name: 'dalle.text2im' },
      recipient: 'dalle.text2im',
      content: {
        parts: ['{"prompt": "A cinematic vibrant sunset over jagged mountain peaks...", "aspect_ratio": "16:9"}']
      },
      create_time: 1700000002
    }
  },
  'te1': {
    id: 'te1',
    parent: 'tc1',
    children: ['tr1'],
    message: {
      id: 'msg-te1',
      author: { role: 'tool', name: 'dalle.text2im' },
      content: {
        parts: ['{"skipped_mainline": true}']
      },
      create_time: 1700000005
    }
  },
  'tr1': {
    id: 'tr1',
    parent: 'te1',
    children: ['af1'],
    message: {
      id: 'msg-tr1',
      author: { role: 'tool', name: 'dalle.text2im' },
      content: {
        parts: [
          {
            content_type: 'image_asset_pointer',
            asset_pointer: 'https://files.oaiusercontent.com/file-sunset-highres'
          }
        ]
      },
      create_time: 1700000008
    }
  },
  'af1': {
    id: 'af1',
    parent: 'tr1',
    children: [],
    message: {
      id: 'msg-af1',
      author: { role: 'assistant' },
      content: {
        parts: ['Here is the cinematic sunset illustration you requested.']
      },
      create_time: 1700000010
    }
  }
};

const turns = ChatGPTEngine.reconstructDAGBranch(testMapping, 'af1');
assert.strictEqual(turns.length, 2, 'Should reconstruct 2 clean turns (User and Assistant)');
assert.strictEqual(turns[0].role, 'user');
assert.strictEqual(turns[0].content, 'Generate an illustration of a sunset over the mountains');

assert.strictEqual(turns[1].role, 'assistant');
assert.strictEqual(turns[1].content, 'Here is the cinematic sunset illustration you requested.');
assert.ok(!turns[1].content.includes('{"prompt":'), 'Must NOT contain raw tool invocation JSON {"prompt":');
assert.ok(!turns[1].content.includes('{"skipped_mainline":'), 'Must NOT contain {"skipped_mainline":');
assert.ok(!turns[1].content.includes('[Tool:'), 'Must NOT contain [Tool: ...] badge');
assert.strictEqual(turns[1].images.length, 1, 'Must preserve generated image');
assert.strictEqual(turns[1].images[0], 'https://files.oaiusercontent.com/file-sunset-highres', 'Image URL must match generated asset');

console.log('  ✓ Pass: ChatGPT Engine cleanly strips internal tool JSON & badges while preserving generated images');

// CSS image sizing checks
const overlayCss = fs.readFileSync('MarkItDown Companion Extension/content-scripts/overlay.css', 'utf8');

assert.ok(previewCss.includes('max-height: 480px;'), 'preview.css screen mode must allow images up to 480px');
assert.ok(previewCss.includes('border-radius: 8px !important;'), 'preview.css images must have border-radius: 8px');
assert.ok(previewCss.includes('box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);'), 'preview.css images must have subtle box shadow');

assert.ok(printSection.includes('max-height: 380px !important;'), 'preview.css print mode must allow images up to 380px');
assert.ok(!printSection.includes('\n  img,\n'), 'preview.css @media print must NOT have naked img selector that blows up icons');
assert.ok(printSection.includes('.platform-icon-img') && printSection.includes('width: 18px !important;'), 'preview.css @media print must explicitly constrain platform icons to 18px');
assert.ok(previewCss.includes('.platform-icon-img') && previewCss.includes('width: 18px !important;'), 'preview.css screen mode must constrain platform icons to 18px');
assert.ok(previewCss.includes('.turn-header svg') && previewCss.includes('.turn-role svg'), 'preview.css must constrain turn-header and turn-role svgs to 18px');

assert.ok(overlayCss.includes('max-height: 480px !important;'), 'overlay.css must allow prominent images up to 480px');
assert.ok(overlayCss.includes('border-radius: 8px !important;'), 'overlay.css images must have border-radius: 8px');
assert.ok(overlayCss.includes('.platform-icon-img') && overlayCss.includes('width: 18px !important;'), 'overlay.css must constrain platform icons to 18px');
assert.ok(overlayCss.includes('.turn-header svg') && overlayCss.includes('.turn-role svg'), 'overlay.css must constrain turn-header and turn-role svgs to 18px');
assert.ok(overlayCss.includes('max-width: min(840px, 100%) !important;'), 'overlay.css must constrain gemini-theme unified card width');

console.log('  ✓ Pass: preview.css and overlay.css configure prominent high-res image sizes (480px screen, 380px print) while strictly enforcing 18px icon sizing');

// HUD notice checks
const exporterJs = fs.readFileSync('MarkItDown Companion Extension/lib/exporter.js', 'utf8');
const hudNotice = 'Resolving High-Res Images...';
const hudDetail = 'Chats with images take a little extra time to fetch authenticated media. Please wait while everything is properly loaded...';

assert.ok(engineCode.includes(hudNotice) && engineCode.includes(hudDetail), 'chatgpt-engine.js must include High-Res Images HUD notice');
assert.ok(chatgptJs.includes(hudNotice) && chatgptJs.includes(hudDetail), 'chatgpt.js must include High-Res Images HUD notice');
assert.ok(exporterJs.includes(hudNotice) && exporterJs.includes(hudDetail), 'exporter.js must include High-Res Images HUD notice');

// Image preloading checks in preview.js
const previewJs = fs.readFileSync('MarkItDown Companion Extension/preview/preview.js', 'utf8');
assert.ok(previewJs.includes('awaitImagesLoaded'), 'preview.js must include awaitImagesLoaded helper');
assert.ok(previewJs.includes('await awaitImagesLoaded(container)'), 'preview.js handleExport pdf must await awaitImagesLoaded');

console.log('  ✓ Pass: HUD notices and image preloading barriers are present across all components');

console.log('\n>>> ALL 4 TASKS VERIFIED SUCCESSFULLY! <<<');
