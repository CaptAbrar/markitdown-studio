import fs from 'fs';
import vm from 'vm';
import assert from 'assert';

console.log('--- Testing ClaudeEngine Ingestion Logic ---');

const engineCode = fs.readFileSync('MarkItDown Companion Extension/lib/api/claude-engine.js', 'utf8');

// Mock browser environment for VM execution
const mockWindow = {
  location: {
    pathname: '/chat/12345678-1234-4000-8000-123456789abc',
    href: 'https://claude.ai/chat/12345678-1234-4000-8000-123456789abc'
  }
};
const mockDocument = {
  cookie: 'lastActiveOrg=org_test_123'
};

const ctx = {
  window: mockWindow,
  document: mockDocument,
  fetch: null, // to be mocked per test
  FileReader: class {
    readAsDataURL() { this.onloadend(); }
  },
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
const ClaudeEngine = vm.runInContext(engineCode + '; ClaudeEngine;', context);
assert.ok(ClaudeEngine, 'ClaudeEngine must be defined');

// Test Case 1: Intermediate tool call node (memory_read) with child text response node
// Reproduces Screenshot 1 & 6 scenario: Claude runs memory_read/view, then replies with actual lecture text
async function testToolCallWithChildResponse() {
  console.log('\n[Test 1] Tree with intermediate tool call (memory_read) followed by assistant response');

  const mockApiResponse = {
    name: 'Signals and systems 01',
    current_leaf_message_uuid: 'msg-tool-call', // Points to intermediate node!
    chat_messages: [
      {
        uuid: 'msg-user-1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        created_at: '2026-08-25T12:13:02.000Z',
        text: 'Start teaching me these pdf. Don\'t skip an6 topic.',
        content: [{ type: 'text', text: 'Start teaching me these pdf. Don\'t skip an6 topic.' }]
      },
      {
        uuid: 'msg-tool-call',
        parent_message_uuid: 'msg-user-1',
        sender: 'assistant',
        index: 1,
        created_at: '2026-08-25T12:13:05.000Z',
        text: '',
        content: [
          {
            type: 'tool_use',
            name: 'memory_read',
            input: { path: '/topics/coursework.md' }
          },
          {
            type: 'tool_result',
            content: [
              {
                type: 'text',
                text: '[updated: 2026-08-21T11:22:56.844725+00:00] [size: 1478 of 49152 bytes — 47674 free]'
              }
            ]
          }
        ]
      },
      {
        uuid: 'msg-final-response',
        parent_message_uuid: 'msg-tool-call',
        sender: 'assistant',
        index: 2,
        created_at: '2026-08-25T12:13:10.000Z',
        text: 'Alright, let\'s build this properly — I\'ll teach you the entire lecture step by step.\n\n# Signals and Systems Complete Masterclass\n\nSignals are representations of information.',
        content: [
          {
            type: 'text',
            text: 'Alright, let\'s build this properly — I\'ll teach you the entire lecture step by step.\n\n# Signals and Systems Complete Masterclass\n\nSignals are representations of information.'
          }
        ]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');

  assert.strictEqual(result.messages.length, 2, 'Must produce exactly 2 turns (1 User, 1 Assistant)');
  assert.strictEqual(result.messages[0].role, 'user');
  assert.strictEqual(result.messages[0].content, 'Start teaching me these pdf. Don\'t skip an6 topic.');

  assert.strictEqual(result.messages[1].role, 'assistant');
  // Must NOT contain internal [Action: memory_read] or raw memory status dump
  assert.ok(!result.messages[1].content.includes('[Action: memory_read]'), 'Must NOT contain [Action: memory_read]');
  assert.ok(!result.messages[1].content.includes('47674 free'), 'Must NOT dump tool_result text');
  // MUST contain the actual assistant text!
  assert.ok(result.messages[1].content.includes('Signals and Systems Complete Masterclass'), 'Must contain assistant text response');
  console.log('  ✓ Pass: Intermediate tool call bypassed, final assistant text correctly preserved in Turn #2');
}

// Test Case 2: Skill file read (view tool dumping 80+ lines of SKILL.md)
async function testInternalSkillViewFiltered() {
  console.log('\n[Test 2] Internal skill view tool (/mnt/skills/.../SKILL.md) filtered out');

  const mockApiResponse = {
    name: 'Microprocessor Note',
    current_leaf_message_uuid: 'msg-assistant-final',
    chat_messages: [
      {
        uuid: 'msg-user-1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        created_at: '2026-10-11T20:55:24.000Z',
        content: [{ type: 'text', text: 'Start teaching me this class pdf in full details' }]
      },
      {
        uuid: 'msg-assistant-final',
        parent_message_uuid: 'msg-user-1',
        sender: 'assistant',
        index: 1,
        created_at: '2026-10-11T20:56:55.000Z',
        content: [
          {
            type: 'tool_use',
            name: 'view',
            input: {
              path: '/mnt/skills/examples/learn/SKILL.md',
              description: 'Reading the learn skill to apply best teaching methodology'
            }
          },
          {
            type: 'tool_result',
            content: [
              {
                type: 'text',
                text: '---\nname: learn\ndescription: Use this skill when user wants intellectual understanding...\n# Learning Mode\nThe goal is not to answer the learner\'s question but to help them...'
              }
            ]
          },
          {
            type: 'text',
            text: 'Alright, let\'s build this properly — I\'ll teach you the entire lecture, concept by concept.\n\n# AVE 4503 — Memory Segmentation & Addressing: Complete Masterclass\n\nBefore anything else, you need to understand the core problem.'
          }
        ]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');

  assert.strictEqual(result.messages.length, 2);
  const assistantTurn = result.messages[1];
  assert.ok(!assistantTurn.content.includes('[Action: view]'), 'Must NOT include [Action: view]');
  assert.ok(!assistantTurn.content.includes('name: learn'), 'Must NOT include SKILL.md YAML header');
  assert.ok(!assistantTurn.content.includes('Use this skill when user wants'), 'Must NOT include SKILL.md body text');
  assert.ok(assistantTurn.content.includes('AVE 4503 — Memory Segmentation & Addressing'), 'Must include genuine assistant text');
  console.log('  ✓ Pass: SKILL.md dump completely omitted, genuine assistant lecture text preserved');
}

// Test Case 3: User-facing code artifact IS preserved
async function testUserArtifactPreserved() {
  console.log('\n[Test 3] User-facing artifacts (tool_use: artifacts) ARE preserved');

  const mockApiResponse = {
    name: 'React Component',
    current_leaf_message_uuid: 'msg-art',
    chat_messages: [
      {
        uuid: 'msg-u',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        content: [{ type: 'text', text: 'Build a button component' }]
      },
      {
        uuid: 'msg-art',
        parent_message_uuid: 'msg-u',
        sender: 'assistant',
        index: 1,
        content: [
          {
            type: 'text',
            text: 'Here is the button component you requested:'
          },
          {
            type: 'tool_use',
            name: 'artifacts',
            input: {
              title: 'Button Component',
              language: 'application/vnd.ant.react',
              content: 'export default function Button() { return <button>Click me</button>; }'
            }
          }
        ]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');

  assert.strictEqual(result.messages.length, 2);
  const content = result.messages[1].content;
  assert.ok(content.includes('Here is the button component you requested:'), 'Must include intro text');
  assert.ok(content.includes('Button Component'), 'Must include artifact title');
  assert.ok(content.includes('```jsx'), 'Must include markdown jsx block');
  assert.ok(content.includes('export default function Button()'), 'Must include component code');
  console.log('  ✓ Pass: User-facing artifact code correctly formatted and preserved');
}

// Test Case 4: Print stylesheet verification for preview.css
function testPrintStylesheetRules() {
  console.log('\n[Test 4] Verify preview.css @media print rules');

  const css = fs.readFileSync('MarkItDown Companion Extension/preview/preview.css', 'utf8');

  // Find @page rule
  assert.ok(css.includes('@page {'), '@page rule must exist in preview.css');
  assert.ok(css.includes('margin: 0;'), '@page must specify margin: 0 to suppress browser default header/footer');

  // Find @media print section
  const printIdx = css.indexOf('@media print');
  assert.ok(printIdx !== -1, '@media print must exist in preview.css');
  const printCss = css.slice(printIdx);

  // Check .turn-card has break-inside: auto and overflow: visible
  assert.ok(printCss.includes('break-inside: auto !important;'), '.turn-card must have break-inside: auto !important');
  assert.ok(printCss.includes('page-break-inside: auto !important;'), '.turn-card must have page-break-inside: auto !important');
  assert.ok(printCss.includes('overflow: visible !important;'), '.turn-preview and containers must have overflow: visible !important');
  assert.ok(printCss.includes('position: static !important;'), '.turn-card must have position: static !important in print');

  // Check .turn-preview resets overflow and clamp
  assert.ok(printCss.includes('-webkit-line-clamp: unset !important;'), '.turn-preview must unset line clamp in print');
  assert.ok(printCss.includes('-webkit-box-orient: unset !important;'), '.turn-preview must unset box orient in print');

  // Check pre wraps cleanly and breaks across pages without clipping
  assert.ok(printCss.includes('white-space: pre-wrap !important;'), 'pre must have white-space: pre-wrap in print');
  assert.ok(printCss.includes('word-break: break-word !important;'), 'pre must have word-break: break-word in print');

  // Check display: block on #messages-container and .turn-card
  assert.ok(printCss.includes('#messages-container {\n    max-width: 100% !important;\n    padding: 0 !important;\n    margin: 0 !important;\n    gap: 0 !important;\n    display: block !important;\n    height: auto !important;\n    min-height: 0 !important;\n    overflow: visible !important;\n  }'), '#messages-container must be block with visible overflow in print');
  assert.ok(printCss.includes('display: block !important;'), '.turn-card must be display: block in print');

  // Check .print-footer is configured to repeat at bottom of each page
  assert.ok(css.includes('.print-footer'), '.print-footer must be styled in preview.css');
  assert.ok(printCss.includes('position: fixed;'), '.print-footer must have position: fixed in print');
  assert.ok(printCss.includes('bottom: 0;'), '.print-footer must have bottom: 0 in print');
  assert.ok(printCss.includes('border-top: 1px solid #e2e8f0;'), '.print-footer must have border-top in print');

  console.log('  ✓ Pass: @media print allows natural pagination, visible overflow, and eliminates gap on page 1');
}

// Test Case 5: Top-level text only message (content array is empty)
async function testTopLevelTextOnly() {
  console.log('\n[Test 5] Message with top-level text only (no content array)');

  const mockApiResponse = {
    name: 'Top level text test',
    current_leaf_message_uuid: 'msg-ass-text',
    chat_messages: [
      {
        uuid: 'msg-u1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        text: 'Hello from user'
      },
      {
        uuid: 'msg-ass-text',
        parent_message_uuid: 'msg-u1',
        sender: 'assistant',
        index: 1,
        text: 'Hello from assistant top-level text'
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');
  assert.strictEqual(result.messages.length, 2);
  assert.strictEqual(result.messages[0].content, 'Hello from user');
  assert.strictEqual(result.messages[1].content, 'Hello from assistant top-level text');
  console.log('  ✓ Pass: Top-level text only messages correctly preserved');
}

// Test Case 6: Cowork session event consolidation
async function testCoworkSessionConsolidation() {
  console.log('\n[Test 6] Cowork session event consolidation');

  const mockEvents = {
    data: [
      {
        event_id: 'ev-1',
        sequence_num: 1,
        event_type: 'user_message',
        payload: { text: 'Fix the bug in auth' },
        created_at: '2026-08-25T10:00:00.000Z'
      },
      {
        event_id: 'ev-2',
        sequence_num: 2,
        event_type: 'tool_execution',
        payload: { path: 'auth.js', description: 'Reading file auth.js' },
        created_at: '2026-08-25T10:00:05.000Z'
      },
      {
        event_id: 'ev-3',
        sequence_num: 3,
        event_type: 'file_edit',
        payload: { path: 'auth.js', description: 'Modified line 42' },
        created_at: '2026-08-25T10:00:10.000Z'
      },
      {
        event_id: 'ev-4',
        sequence_num: 4,
        event_type: 'assistant_message',
        payload: { text: 'I fixed the authentication bug by handling null tokens.' },
        created_at: '2026-08-25T10:00:15.000Z'
      }
    ],
    next_cursor: null
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockEvents
  });

  const result = await ClaudeEngine.fetchCoworkSession('org_test_123', 'cse_test_session');
  assert.strictEqual(result.messages.length, 2, 'Must produce 2 turns (1 User, 1 Assistant)');
  assert.strictEqual(result.messages[0].role, 'user');
  assert.strictEqual(result.messages[0].content, 'Fix the bug in auth');
  assert.strictEqual(result.messages[1].role, 'assistant');
  assert.strictEqual(result.messages[1].content, 'I fixed the authentication bug by handling null tokens.');
  console.log('  ✓ Pass: Cowork session tools omitted, assistant message clean and intact');
}

// Test Case 7: Tool result containing image gallery extracts image URL
async function testToolResultImagesExtracted() {
  console.log('\n[Test 7] Tool result containing images extracts image URLs properly');

  const mockApiResponse = {
    name: 'Image generator test',
    current_leaf_message_uuid: 'msg-img',
    chat_messages: [
      {
        uuid: 'msg-u',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        content: [{ type: 'text', text: 'Generate a chart' }]
      },
      {
        uuid: 'msg-img',
        parent_message_uuid: 'msg-u',
        sender: 'assistant',
        index: 1,
        content: [
          {
            type: 'text',
            text: 'Here is your chart:'
          },
          {
            type: 'tool_result',
            content: [
              {
                type: 'image_gallery',
                images: [{ url: 'https://images.claude.ai/chart123.png' }]
              }
            ]
          }
        ]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');
  assert.strictEqual(result.messages.length, 2);
  assert.strictEqual(result.messages[1].images.length, 1);
  assert.strictEqual(result.messages[1].images[0], 'https://images.claude.ai/chart123.png');
  console.log('  ✓ Pass: Image URLs in tool results successfully preserved');
}

// Test Case 8: TopText snippet upgrade (prevent content loss when msg.text has full lecture and content array has only a prefix snippet)
async function testTopTextSnippetUpgrade() {
  console.log('\n[Test 8] Prevent content loss: topText full text preserved when content array has prefix snippet');

  const mockApiResponse = {
    name: 'TopText Snippet Upgrade Test',
    current_leaf_message_uuid: 'msg-ass-full',
    chat_messages: [
      {
        uuid: 'msg-u1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        text: 'Explain signals and systems in 50 pages'
      },
      {
        uuid: 'msg-ass-full',
        parent_message_uuid: 'msg-u1',
        sender: 'assistant',
        index: 1,
        text: 'Sure, here is the complete 50-page lecture text explaining continuous and discrete-time signals.',
        content: [
          {
            type: 'text',
            text: 'Sure'
          }
        ]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');
  assert.strictEqual(result.messages.length, 2);
  assert.strictEqual(
    result.messages[1].content,
    'Sure, here is the complete 50-page lecture text explaining continuous and discrete-time signals.',
    'Full lecture text from msg.text must replace the single-word snippet'
  );
  console.log('  ✓ Pass: msg.text full lecture response preserved, snippet upgraded');
}

// Test Case 9: Cowork session where payload.content is an array of content blocks
async function testCoworkArrayContent() {
  console.log('\n[Test 9] Cowork session with array content blocks in payload');

  const mockEvents = {
    data: [
      {
        event_id: 'ev-1',
        sequence_num: 1,
        event_type: 'user_message',
        payload: { text: 'Fix the auth middleware bug' },
        created_at: '2026-08-25T10:00:00.000Z'
      },
      {
        event_id: 'ev-2',
        sequence_num: 2,
        event_type: 'assistant_message',
        payload: {
          content: [
            { type: 'text', text: 'I examined auth.js and applied the security token validation fix.' }
          ]
        },
        created_at: '2026-08-25T10:00:15.000Z'
      }
    ],
    next_cursor: null
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockEvents
  });

  const result = await ClaudeEngine.fetchCoworkSession('org_test_123', 'cse_test_session');
  assert.strictEqual(result.messages.length, 2, 'Must produce exactly 2 turns');
  assert.strictEqual(result.messages[0].role, 'user');
  assert.strictEqual(result.messages[1].role, 'assistant');
  assert.strictEqual(result.messages[1].content, 'I examined auth.js and applied the security token validation fix.');
  console.log('  ✓ Pass: Cowork session array content blocks properly extracted');
}

// Test Case 10: Multi-child tree descent prioritizing conversational content over newer tool probes
async function testMultiChildDescentWithContent() {
  console.log('\n[Test 10] Tree descent prioritizes child branch with conversational text over newer empty tool probes');

  const mockApiResponse = {
    name: 'Signals and systems 01',
    current_leaf_message_uuid: 'msg-tool-call',
    chat_messages: [
      {
        uuid: 'msg-user-1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        text: 'Start teaching me these pdf.'
      },
      {
        uuid: 'msg-tool-call',
        parent_message_uuid: 'msg-user-1',
        sender: 'assistant',
        index: 1,
        content: [{ type: 'tool_use', name: 'memory_read', input: { path: '/topics/coursework.md' } }]
      },
      // Child A: Newer timestamp, but contains only an internal tool result probe with no user-facing text
      {
        uuid: 'msg-child-tool-probe',
        parent_message_uuid: 'msg-tool-call',
        sender: 'assistant',
        index: 2,
        created_at: '2026-08-25T12:13:08.000Z',
        updated_at: '2026-08-25T12:13:08.000Z',
        content: [{ type: 'tool_result', content: [{ type: 'text', text: '[updated: 2026-08-21T11:22:56]' }] }]
      },
      // Child B: The genuine assistant lecture masterclass response
      {
        uuid: 'msg-child-lecture-masterclass',
        parent_message_uuid: 'msg-tool-call',
        sender: 'assistant',
        index: 3,
        created_at: '2026-08-25T12:13:05.000Z',
        updated_at: '2026-08-25T12:13:05.000Z',
        content: [{ type: 'text', text: '# Signals and Systems Complete Masterclass\n\nSignals are representations of information.' }]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');
  assert.strictEqual(result.messages.length, 2, 'Must yield 2 turns');
  assert.ok(result.messages[1].content.includes('Signals and Systems Complete Masterclass'), 'Must descend into child with real content');
  console.log('  ✓ Pass: Descent chose branch with actual lecture content over empty tool probe');
}

// Test Case 11: Tree descent fallback when current_leaf_message_uuid points to an empty leaf
async function testEmptyLeafFallback() {
  console.log('\n[Test 11] Fallback when current_leaf_message_uuid points to an empty leaf without children');

  const mockApiResponse = {
    name: 'Empty Leaf Fallback Test',
    current_leaf_message_uuid: 'msg-empty-leaf', // Points to leaf with no text
    chat_messages: [
      {
        uuid: 'msg-user-1',
        parent_message_uuid: '00000000-0000-4000-8000-000000000000',
        sender: 'human',
        index: 0,
        text: 'Start teaching me'
      },
      {
        uuid: 'msg-empty-leaf',
        parent_message_uuid: 'msg-user-1',
        sender: 'assistant',
        index: 1,
        content: [{ type: 'tool_use', name: 'memory_read', input: { path: '/topics/coursework.md' } }]
      },
      {
        uuid: 'msg-real-leaf',
        parent_message_uuid: 'msg-user-1',
        sender: 'assistant',
        index: 2,
        content: [{ type: 'text', text: 'Signals and systems complete lecture.' }]
      }
    ]
  };

  ctx.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => mockApiResponse
  });

  const result = await ClaudeEngine.fetchStandardConversation('org_test_123', '12345678-1234-4000-8000-123456789abc');
  assert.strictEqual(result.messages.length, 2, 'Must yield 2 turns');
  assert.ok(result.messages[1].content.includes('Signals and systems complete lecture.'), 'Must fall back to leaf with content');
  console.log('  ✓ Pass: Fallback selected active candidate leaf with conversational lecture text');
}

// Test Case 12: Universal ChatExporter.consolidateTurns logic
function testExporterConsolidation() {
  console.log('\n[Test 12] Universal ChatExporter.consolidateTurns merges consecutive assistant turns cleanly');

  const exporterCode = fs.readFileSync('MarkItDown Companion Extension/lib/exporter.js', 'utf8');
  const exporterContext = vm.createContext({
    chrome: { runtime: { getURL: (p) => p } },
    document: { createElement: () => ({ querySelectorAll: () => [], replaceWith: () => {} }) },
    window: {},
    console,
    Array,
    Set,
    Map,
    String,
    Boolean,
    Date
  });

  const ChatExporter = vm.runInContext(exporterCode + '; ChatExporter;', exporterContext);
  assert.ok(typeof ChatExporter.consolidateTurns === 'function', 'ChatExporter.consolidateTurns must be exported');

  const rawTurns = [
    { role: 'user', content: 'Explain Fourier Transform' },
    { role: 'assistant', content: 'Let me begin with the continuous Fourier transform.', images: ['img1.png'] },
    { role: 'assistant', content: 'Now here is the discrete-time Fourier transform (DTFT).', images: ['img1.png', 'img2.png'] }
  ];

  const consolidated = ChatExporter.consolidateTurns(rawTurns);
  assert.strictEqual(consolidated.length, 2, 'Must merge consecutive assistant turns into 1');
  assert.strictEqual(consolidated[0].role, 'user');
  assert.strictEqual(consolidated[1].role, 'assistant');
  assert.ok(consolidated[1].content.includes('continuous Fourier transform'));
  assert.ok(consolidated[1].content.includes('discrete-time Fourier transform'));
  assert.strictEqual(consolidated[1].images.length, 2, 'Images must be deduplicated');
  console.log('  ✓ Pass: ChatExporter.consolidateTurns successfully merges turns and deduplicates images');
}

async function runAll() {
  await testToolCallWithChildResponse();
  await testInternalSkillViewFiltered();
  await testUserArtifactPreserved();
  testPrintStylesheetRules();
  await testTopLevelTextOnly();
  await testCoworkSessionConsolidation();
  await testToolResultImagesExtracted();
  await testTopTextSnippetUpgrade();
  await testCoworkArrayContent();
  await testMultiChildDescentWithContent();
  await testEmptyLeafFallback();
  testExporterConsolidation();
  console.log('\n>>> ALL 12 DEEP VERIFICATION SUITES PASSED! <<<\n');
}

runAll().catch((err) => {
  console.error('\n❌ Test Failure:', err);
  process.exit(1);
});
