/**
 * MarkItDown Companion — Gemini Content Script
 * Features:
 *   - Token estimation via character-count heuristic (~4 chars/token)
 *   - Usage bar overlay with estimated token count
 *   - 90% threshold warning with summary prompts
 *   - Chat export (scrapes DOM)
 *   - Markdown file injection into chat input
 */

; (function () {
  'use strict'

  function createSafeElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'style') {
        el.style.cssText = v
      } else if (k === 'class' || k === 'className') {
        el.className = v
      } else if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.substring(2).toLowerCase(), v)
      } else {
        el.setAttribute(k, v)
      }
    }
    children.forEach((child) => {
      if (typeof child === 'string') {
        el.appendChild(document.createTextNode(child))
      } else if (child instanceof HTMLElement || child instanceof SVGElement || child instanceof Text) {
        el.appendChild(child)
      }
    })
    return el
  }

  function createDocSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '11')
    svg.setAttribute('height', '11')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    svg.style.flexShrink = '0'

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z')
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
    poly.setAttribute('points', '14 2 14 8 20 8')
    const l1 = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    l1.setAttribute('x1', '16'); l1.setAttribute('y1', '13'); l1.setAttribute('x2', '8'); l1.setAttribute('y2', '13')
    const l2 = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    l2.setAttribute('x1', '16'); l2.setAttribute('y1', '17'); l2.setAttribute('x2', '8'); l2.setAttribute('y2', '17')

    svg.appendChild(path)
    svg.appendChild(poly)
    svg.appendChild(l1)
    svg.appendChild(l2)
    return svg
  }

  function createSlidersSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '11')
    svg.setAttribute('height', '11')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    svg.style.flexShrink = '0'

    const lines = [
      ['4', '21', '4', '14'],
      ['4', '10', '4', '3'],
      ['12', '21', '12', '12'],
      ['12', '8', '12', '3'],
      ['20', '21', '20', '16'],
      ['20', '12', '20', '3'],
      ['1', '14', '7', '14'],
      ['9', '8', '15', '8'],
      ['17', '16', '23', '16']
    ]
    lines.forEach(([x1, y1, x2, y2]) => {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line')
      l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2)
      svg.appendChild(l)
    })
    return svg
  }

  function createSparkleSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '11')
    svg.setAttribute('height', '11')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'currentColor')
    svg.style.flexShrink = '0'

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z')
    svg.appendChild(path)
    return svg
  }

  function createRefreshSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '11')
    svg.setAttribute('height', '11')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    svg.style.flexShrink = '0'

    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
    poly.setAttribute('points', '23 4 23 10 17 10')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M20.49 15a9 9 0 1 1-2.12-9.36L23 10')
    svg.appendChild(poly)
    svg.appendChild(path)
    return svg
  }

  const PLATFORM = 'gemini'
  const GEMINI_TOKEN_LIMIT = 1000000 // ~1M tokens for Gemini 1.5 Pro
  let usageLineEl = null
  let currentUsage = { percentage: 0, level: 'normal' }
  let totalTokensEstimated = 0

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] Gemini content script loaded')
    startTokenEstimation()
    listenForMessages()
    injectExportButtons()
    checkHandoffPrompt()
    checkPendingInjections()

    // Ensure the inline usage bar is attached and updated periodically
    setInterval(attachUsageLine, 1000)
  }

  function checkHandoffPrompt() {
    try {
      chrome.storage.local.get({ markitdown_handoff_prompt: null }, (data) => {
        if (data.markitdown_handoff_prompt) {
          let attempts = 0;
          const tryInject = () => {
            if (attempts > 30) return;
            attempts++;
            const success = injectMarkdownIntoChatSilently(data.markitdown_handoff_prompt, 'Summary Prompt');
            if (success) {
              chrome.storage.local.remove('markitdown_handoff_prompt');
            } else {
              setTimeout(tryInject, 500);
            }
          };
          setTimeout(tryInject, 500);
        }
      });
    } catch (e) {}
  }

  // ===== Pending Injections Queue Management =====
  function checkPendingInjections() {
    try {
      chrome.storage.local.get({ pendingInjections: null }, (data) => {
        const pending = data.pendingInjections
        if (!pending || pending.providerId !== PLATFORM) return

        const queue = pending.queue || []
        if (queue.length === 0) {
          chrome.storage.local.remove('pendingInjections')
          return
        }

        const item = queue[0]

        // Wait and poll for the chat input box to appear
        let attempts = 0
        const maxAttempts = 30 // 30 * 300ms = 9 seconds max wait time

        const tryInject = () => {
          const success = injectMarkdownIntoChatSilently(item.markdown, item.fileName)
          if (success) {
            const nextQueue = queue.slice(1)
            if (nextQueue.length === 0) {
              chrome.storage.local.remove('pendingInjections')
            } else {
              chrome.storage.local.set({
                pendingInjections: {
                  ...pending,
                  queue: nextQueue
                }
              })
              showQueueFloatingOverlay(nextQueue[0].fileName, nextQueue.length)
            }
          } else if (attempts < maxAttempts) {
            attempts++
            setTimeout(tryInject, 300)
          } else {
            console.warn('[MarkItDown] Could not find chat input after maximum attempts')
          }
        }

        // Start polling after a short delay
        setTimeout(tryInject, 500)
      })
    } catch {
      // Ignore extension context invalidated
    }
  }

  function injectMarkdownIntoChatSilently(markdown, fileName) {
    const inputSelectors = [
      '[contenteditable="true"]',
      'rich-textarea [contenteditable]',
      'textarea',
      '[role="textbox"]',
      '.ql-editor',
    ]

    for (const selector of inputSelectors) {
      const input = document.querySelector(selector)
      if (input) {
        if (input.tagName === 'TEXTAREA') {
          input.value = markdown
          input.dispatchEvent(new Event('input', { bubbles: true }))
        } else {
          input.focus()
          try {
            const dataTransfer = new DataTransfer()
            dataTransfer.setData('text/plain', markdown)
            const pasteEvent = new ClipboardEvent('paste', {
              clipboardData: dataTransfer,
              bubbles: true,
              cancelable: true
            })
            input.dispatchEvent(pasteEvent)
            // Fallback for some editors
            if (!input.textContent.includes(markdown.substring(0, 10))) {
              document.execCommand('insertText', false, markdown)
            }
          } catch (err) {
            document.execCommand('insertText', false, markdown)
          }
        }
        showToast(`Document "${fileName}" injected into chat`)
        return true
      }
    }
    return false
  }

  function showQueueFloatingOverlay(nextFileName, remaining) {
    const existing = document.getElementById('markitdown-queue-overlay')
    if (existing) existing.remove()

    // Ensure CSS styles exist for animations & hovers
    let style = document.getElementById('markitdown-overlay-styles')
    if (!style) {
      style = document.createElement('style')
      style.id = 'markitdown-overlay-styles'
      style.textContent = `
        @keyframes markitdown-slide-down {
          from {
            transform: translate(-50%, -40px);
            opacity: 0;
          }
          to {
            transform: translate(-50%, 0);
            opacity: 1;
          }
        }
        @keyframes markitdown-pulse {
          0% { transform: scale(0.8); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(0.8); opacity: 0.5; }
        }
        .markitdown-top-overlay {
          animation: markitdown-slide-down 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .markitdown-pulse-block {
          animation: markitdown-pulse 2s infinite ease-in-out;
        }
        .markitdown-btn-hover:hover {
          background-color: #10b981 !important;
          color: #ffffff !important;
          border-color: #10b981 !important;
        }
        .markitdown-cancel-hover:hover {
          background-color: rgba(255, 255, 255, 0.1) !important;
          color: #ffffff !important;
          border-color: #ffffff !important;
        }
      `
      document.head.appendChild(style)
    }

    const overlay = document.createElement('div')
    overlay.id = 'markitdown-queue-overlay'
    overlay.className = 'markitdown-overlay markitdown-top-overlay'
    overlay.style.cssText = `
      position: fixed;
      top: 24px;
      left: 50%;
      z-index: 10000;
      background: #000000;
      color: #ffffff;
      border: 2px solid #10b981;
      padding: 16px 20px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      box-shadow: 8px 8px 0px 0px rgba(16, 185, 129, 0.3);
      width: 380px;
      border-radius: 0 !important;
    `

    overlay.replaceChildren();

    const titleDiv = createSafeElement('div', {
      style: "display: flex; align-items: center; gap: 8px; font-weight: bold; margin-bottom: 6px; color: #10b981; text-transform: uppercase; letter-spacing: 0.08em; font-size: 11px;"
    }, [
      createSafeElement('span', {
        class: 'markitdown-pulse-block',
        style: 'display: inline-block; width: 6px; height: 6px; background-color: #10b981; border-radius: 50%;'
      }),
      ' 📄 MULTI-DOCUMENT PIPELINE'
    ]);

    const descDiv = createSafeElement('div', {
      style: "margin-bottom: 14px; color: #e0e0e0; line-height: 1.5; font-size: 11px;"
    }, [
      'Next file ready: ',
      createSafeElement('span', { style: 'color: #ffffff; font-weight: bold;' }, [`"${nextFileName}"`]),
      createSafeElement('br'),
      createSafeElement('span', { style: 'color: #848484; font-size: 10px;' }, [`${remaining} file${remaining > 1 ? 's' : ''} remaining in queue`])
    ]);

    const pasteBtn = createSafeElement('button', {
      id: 'markitdown-queue-paste-btn',
      class: 'markitdown-btn-hover',
      style: `
        flex: 1;
        background: #ffffff;
        color: #000000;
        border: 1px solid #ffffff;
        padding: 8px 12px;
        cursor: pointer;
        font-family: inherit;
        font-weight: bold;
        font-size: 10px;
        text-transform: uppercase;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        border-radius: 0 !important;
      `
    }, ['INJECT NEXT FILE']);

    const cancelBtn = createSafeElement('button', {
      id: 'markitdown-queue-cancel-btn',
      class: 'markitdown-cancel-hover',
      style: `
        background: transparent;
        color: #848484;
        border: 1px solid #7e7576;
        padding: 8px 12px;
        cursor: pointer;
        font-family: inherit;
        font-size: 10px;
        text-transform: uppercase;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        border-radius: 0 !important;
      `
    }, ['SKIP QUEUE']);

    const btnDiv = createSafeElement('div', { style: 'display: flex; gap: 10px;' }, [pasteBtn, cancelBtn]);

    overlay.appendChild(titleDiv);
    overlay.appendChild(descDiv);
    overlay.appendChild(btnDiv);

    document.body.appendChild(overlay)

    overlay.querySelector('#markitdown-queue-paste-btn').addEventListener('click', () => {
      overlay.remove()
      checkPendingInjections()
    })

    overlay.querySelector('#markitdown-queue-cancel-btn').addEventListener('click', () => {
      overlay.remove()
      try {
        chrome.storage.local.remove('pendingInjections')
      } catch { }
      showToast('Queue canceled', 'error')
    })
  }

  // ===== Usage Bar =====
  function isDarkMode() {
    // 1. Check explicit dark theme class / attributes
    if (
      document.documentElement.classList.contains('dark') ||
      document.body.classList.contains('dark') ||
      document.body.classList.contains('theme-dark') ||
      document.body.classList.contains('bard-theme-dark') ||
      document.querySelector('[data-theme="dark"], [data-mode="dark"]')
    ) {
      return true
    }

    // 2. Check explicit light class / attributes
    if (
      document.documentElement.classList.contains('light') ||
      document.body.classList.contains('light') ||
      document.body.classList.contains('theme-light') ||
      document.querySelector('[data-theme="light"], [data-mode="light"]')
    ) {
      return false
    }

    // 3. System preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return true
    }

    // 4. Background luminance check
    try {
      const targets = [
        document.body, 
        document.documentElement, 
        document.querySelector('main'), 
        document.querySelector('chat-window'),
        document.querySelector('[class*="chat-window"]')
      ]
      for (const el of targets) {
        if (!el) continue
        const bg = window.getComputedStyle(el).backgroundColor
        if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
          const rgb = bg.match(/\d+/g)
          if (rgb && rgb.length >= 3) {
            const r = parseInt(rgb[0], 10)
            const g = parseInt(rgb[1], 10)
            const b = parseInt(rgb[2], 10)
            const brightness = (r * 299 + g * 587 + b * 114) / 1000
            return brightness < 128
          }
        }
      }
    } catch (e) {}

    // Default to true (dark theme) for modern Gemini interface
    return true
  }

  function getHostOrParent(el) {
    if (!el) return null
    if (el.parentElement) return el.parentElement
    const root = typeof el.getRootNode === 'function' ? el.getRootNode() : null
    if (root && root.host) return root.host
    return null
  }

  function closestAcrossShadow(el, selector) {
    let curr = el
    while (curr && curr !== document && curr !== document.documentElement) {
      if (typeof curr.matches === 'function' && curr.matches(selector)) {
        return curr
      }
      curr = getHostOrParent(curr)
    }
    return null
  }

  function findGeminiChatbox(inputEl) {
    if (!inputEl) return null

    // 1. Look for known outer prompt card container elements across shadow boundaries
    const knownOuterSelectors = [
      '.bottom-container',
      '[class*="bottom-container"]',
      'chat-window-input',
      '.chat-window-input-container',
      '[class*="chat-window-input"]',
      '.chat-input-container',
      '[class*="chat-input-container"]',
      'input-area-v2',
      '.input-area-container',
      '[class*="input-area-container"]',
      'input-area',
      '.input-area',
      '[class*="input-area"]',
      'form'
    ]
    for (const sel of knownOuterSelectors) {
      const found = closestAcrossShadow(inputEl, sel)
      if (found) return found
    }

    // 2. Ascend up the DOM tree across shadow boundaries to locate the outer prompt card that encloses
    // both the typing field AND the action buttons (+ button, model picker, mic).
    let curr = getHostOrParent(inputEl)
    let bestCandidate = null

    while (curr && curr !== document.body && curr !== document.documentElement) {
      // Don't climb into the main conversation scroll area or whole page
      const isHistoryOrMain = curr.tagName === 'MAIN' || 
                              curr.getAttribute?.('role') === 'main' || 
                              (curr.className && typeof curr.className === 'string' && (
                                curr.className.includes('conversation') || 
                                curr.className.includes('chat-history') ||
                                curr.className.includes('infinite-scroll')
                              ))
      if (isHistoryOrMain) break

      // Check if curr contains tools/action buttons or controls
      const hasTools = curr.querySelector(
        'button[aria-label*="tool"], button[aria-label*="Add"], button[aria-label*="prompt"], button[aria-label*="Mic"], [aria-label*="model"], [data-test-id*="model"], button[aria-label*="send"], button[aria-label*="Send"], [class*="speech"], [class*="mic"], mat-icon'
      )

      if (hasTools && (curr.contains(inputEl) || (inputEl.getRootNode && curr.contains(inputEl.getRootNode().host)))) {
        bestCandidate = curr
        // Check if curr has the large border radius of the prompt card
        try {
          const comp = window.getComputedStyle(curr)
          const br = parseInt(comp.borderRadius, 10) || 0
          if (br >= 16) {
            return curr
          }
        } catch (e) {}
      }

      curr = getHostOrParent(curr)
    }

    if (bestCandidate) return bestCandidate

    // 3. Fallback: parent of rich-textarea with substantial width
    const richTextarea = closestAcrossShadow(inputEl, 'rich-textarea')
    if (richTextarea && richTextarea.parentElement) {
      let p = richTextarea.parentElement
      while (p && p !== document.body && p.offsetWidth < 300) {
        p = p.parentElement
      }
      if (p && p !== document.body) return p
    }

    return closestAcrossShadow(inputEl, 'form') || getHostOrParent(inputEl)
  }

  function injectUsageLine() {
    if (document.getElementById('markitdown-usage-line')) {
      usageLineEl = document.getElementById('markitdown-usage-line')
      return
    }

    usageLineEl = document.createElement('div')
    usageLineEl.id = 'markitdown-usage-line'
    usageLineEl.className = 'markitdown-overlay markitdown-unified-card gemini-theme'

    renderUsageLineHtml(0)
    setupUsageLineListeners()
  }

  function renderUsageLineHtml(percentage) {
    if (!usageLineEl) return

    const pctText = percentage.toFixed(1) + '%'
    const fillWidth = Math.min(percentage, 100)

    usageLineEl.replaceChildren();

    // 1. Export Buttons Group on the Left
    const exportGroup = createSafeElement('div', {
      id: 'markitdown-export-group',
      class: 'markitdown-export-group gemini-theme'
    }, [
      createSafeElement('button', {
        class: 'markitdown-export-btn gemini-btn',
        id: 'markitdown-export-md'
      }, [createDocSvg(), ' MD']),
      createSafeElement('button', {
        class: 'markitdown-export-btn gemini-btn',
        id: 'markitdown-export-pdf'
      }, [createDocSvg(), ' PDF']),
      createSafeElement('button', {
        class: 'markitdown-export-btn gemini-btn',
        id: 'markitdown-export-custom'
      }, [createSlidersSvg(), ' CUSTOM'])
    ]);

    // 2. Divider
    const divider = createSafeElement('div', { class: 'markitdown-unified-divider' });

    // 3. Telemetry segment on the Right
    const telemetrySeg = createSafeElement('div', { class: 'markitdown-telemetry-seg gemini-usage' }, [
      createSafeElement('div', { class: 'markitdown-telemetry-header' }, [
        createSafeElement('div', { class: 'markitdown-telemetry-title', style: 'color: #8ab4f8;' }, [
          createSparkleSvg(),
          createSafeElement('span', {}, ['GEMINI (ESTIMATED)'])
        ]),
        createSafeElement('span', { class: 'markitdown-inline-pct-badge' }, [pctText])
      ]),
      createSafeElement('div', { class: 'markitdown-telemetry-track' }, [
        createSafeElement('div', { class: 'markitdown-telemetry-fill gemini-fill', style: `width: ${fillWidth}%` })
      ]),
      createSafeElement('div', { class: 'markitdown-telemetry-subrow' }, [
        createSafeElement('span', { class: 'markitdown-telemetry-subtext' }, [
          `~${formatNumber(totalTokensEstimated)} / ~${formatNumber(GEMINI_TOKEN_LIMIT)} TOKENS · DAILY LIMIT`
        ]),
        createSafeElement('button', { class: 'markitdown-inline-refresh', title: 'Refresh usage' }, [createRefreshSvg()])
      ])
    ]);

    usageLineEl.appendChild(exportGroup);
    usageLineEl.appendChild(divider);
    usageLineEl.appendChild(telemetrySeg);

    // Bind export button listeners
    const md = usageLineEl.querySelector('#markitdown-export-md');
    const pdf = usageLineEl.querySelector('#markitdown-export-pdf');
    const custom = usageLineEl.querySelector('#markitdown-export-custom');
    if (md) md.addEventListener('click', () => exportChat('markdown'));
    if (pdf) pdf.addEventListener('click', () => exportChat('pdf'));
    if (custom) custom.addEventListener('click', () => openCustomExport());
  }

  function setupUsageLineListeners() {
    if (!usageLineEl) return
    const refreshBtn = usageLineEl.querySelector('.markitdown-inline-refresh')
    if (refreshBtn) {
      refreshBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        const svg = refreshBtn.querySelector('svg')
        if (svg) svg.style.animation = 'markitdown-spin 0.65s linear infinite'
        try {
          estimateTokens()
        } finally {
          setTimeout(() => {
            if (svg) svg.style.animation = ''
          }, 700)
        }
      })
    }
  }

  function isValidGeminiInput(el) {
    if (!el) return false

    // If el has tag/attributes, ensure it is actually an editable input (reject select buttons/dropdowns)
    if (el.tagName && el.tagName !== 'TEXTAREA' && el.tagName !== 'INPUT' && !el.isContentEditable && !el.hasAttribute?.('contenteditable')) {
      return false
    }

    // If el is explicitly inside Gemini's prompt composer or input area, it is ALWAYS valid!
    if (closestAcrossShadow(el, 'rich-textarea, input-area-v2, input-area, .input-area-container, [class*="input-area"], chat-window-input, [class*="chat-window-input"], .bottom-container, [class*="bottom-container"]')) {
      return true
    }

    // STRICT REJECTION: Reject anything actually inside code blocks, responses, turns, or code editors
    const invalidContainer = closestAcrossShadow(
      el,
      'pre, code, .code-block, [class*="code-block"], [class*="code_snippet"], message-content, model-response, [class*="response-container"], [class*="model-response"], user-query, [data-test-id*="conversation-turn"], [class*="cm-editor"], .monaco-editor, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], [class*="terminal"]'
    )
    if (invalidContainer) return false

    return true
  }

  function findGeminiInput() {
    // 0. Check custom elements directly (supporting both Light DOM and open Shadow DOM)
    const hostTags = ['rich-textarea', 'input-area-v2', 'input-area']
    for (const tag of hostTags) {
      const hosts = document.querySelectorAll(tag)
      for (const host of hosts) {
        const lightInput = host.querySelector(
          '.ql-editor[contenteditable="true"], .ql-editor[contenteditable], .ql-editor, [contenteditable="true"], [contenteditable]:not([contenteditable="false"]), textarea.textarea, textarea, [role="textbox"][contenteditable="true"]'
        )
        if (lightInput && isValidGeminiInput(lightInput)) return lightInput

        if (host.shadowRoot) {
          const shadowInput = host.shadowRoot.querySelector(
            '.ql-editor[contenteditable="true"], .ql-editor[contenteditable], .ql-editor, [contenteditable="true"], [contenteditable]:not([contenteditable="false"]), textarea.textarea, textarea, [role="textbox"][contenteditable="true"]'
          )
          if (shadowInput && isValidGeminiInput(shadowInput)) return shadowInput
        }
      }
    }

    // 1. Direct targeted composer selectors for Gemini
    const composerSelectors = [
      'rich-textarea [contenteditable="true"]',
      'rich-textarea div[contenteditable="true"]',
      'rich-textarea [contenteditable]',
      'div.ql-editor[contenteditable="true"]',
      'div.ql-editor[contenteditable]',
      'div.ql-editor',
      'rich-textarea .ql-editor',
      'input-area-v2 [contenteditable="true"]',
      'input-area-v2 [contenteditable]',
      'input-area-v2 textarea',
      'input-area [contenteditable="true"]',
      'input-area [contenteditable]',
      'input-area textarea',
      '.input-area-container [contenteditable="true"]',
      '.input-area-container [contenteditable]',
      '.input-area-container textarea',
      '[class*="input-area-container"] [contenteditable="true"]',
      'chat-window-input [contenteditable="true"]',
      'chat-window-input [contenteditable]',
      'chat-window-input textarea',
      '[class*="chat-window-input"] [contenteditable="true"]',
      '[class*="bottom-container"] [contenteditable="true"]',
      '[class*="bottom-container"] [contenteditable]',
      '[class*="bottom-container"] textarea',
      'textarea.textarea',
      'div[role="combobox"][contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
      '[contenteditable="true"][aria-label*="Enter a prompt"]',
      '[contenteditable="true"][aria-label*="Ask Gemini"]',
      '[contenteditable="true"][aria-label*="Ask"]',
      '[contenteditable][data-placeholder*="Ask Gemini"]',
      '[contenteditable][data-placeholder*="Enter a prompt"]',
      'textarea[aria-label*="Enter a prompt"]',
      'textarea[aria-label*="Ask Gemini"]',
      'textarea[aria-label*="Ask"]',
      'div[role="combobox"]',
      'div[role="textbox"]'
    ]

    for (const sel of composerSelectors) {
      const el = document.querySelector(sel)
      if (el && isValidGeminiInput(el)) return el
    }

    // 2. Reliable Fallback: Search within composer containers first, then candidate inputs
    const fallbackCandidates = document.querySelectorAll(
      'rich-textarea [contenteditable], input-area-v2 [contenteditable], .input-area-container [contenteditable], [class*="bottom-container"] [contenteditable], [role="combobox"][contenteditable="true"], [role="textbox"][contenteditable="true"], [contenteditable="true"], textarea'
    )
    for (const el of fallbackCandidates) {
      if (isValidGeminiInput(el)) return el
    }

    return null
  }

  function attachUsageLine() {
    // If usageLineEl was previously appended into an invalid code/response container, remove it
    if (usageLineEl && usageLineEl.parentElement) {
      const invalidParent = usageLineEl.closest(
        'pre, code, .code-block, [class*="code-block"], [class*="code_snippet"], message-content, model-response, [class*="response-container"], user-query, [data-test-id*="conversation-turn"], [class*="cm-editor"], .monaco-editor, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], [class*="terminal"]'
      )
      if (invalidParent && !usageLineEl.closest('rich-textarea, input-area-v2, input-area, .input-area-container, chat-window-input, [class*="bottom-container"]')) {
        usageLineEl.remove()
      }
    }

    // Find Gemini's chat input text area
    const inputEl = findGeminiInput()
    if (!inputEl) return

    const chatbox = findGeminiChatbox(inputEl)
    if (!chatbox) return

    // Ensure chatbox itself is never inside a code block, canvas, or message response
    if (chatbox.closest('pre, code, .code-block, [class*="code-block"], message-content, model-response, [class*="response-container"], user-query, [data-test-id*="conversation-turn"], [class*="cm-editor"], .monaco-editor, [class*="canvas"]') &&
        !chatbox.closest('rich-textarea, input-area-v2, input-area, .input-area-container, chat-window-input, [class*="bottom-container"]')) {
      return
    }

    injectUsageLine()

    // Append it cleanly to the Gemini input area wrapper / bottom bar container
    if (usageLineEl) {
      usageLineEl.classList.add('gemini-usage')
      // Apply theme-dark or theme-light explicitly
      if (isDarkMode()) {
        usageLineEl.classList.add('theme-dark')
        usageLineEl.classList.remove('theme-light')
      } else {
        usageLineEl.classList.add('theme-light')
        usageLineEl.classList.remove('theme-dark')
      }

      // Force a clean Sans-Serif font-family stack
      usageLineEl.style.setProperty(
        'font-family', 
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", 
        'important'
      )

      // Find the prompt pill capsule element to position usageLineEl cleanly below it
      const promptPill = closestAcrossShadow(inputEl, 'rich-textarea') ||
                         closestAcrossShadow(inputEl, '[class*="input-area"]') ||
                         closestAcrossShadow(inputEl, '[class*="text-input"]') ||
                         (inputEl.getRootNode && inputEl.getRootNode().host) ||
                         inputEl.parentElement

      // Attach cleanly:
      // If promptPill is inside chatbox and promptPill !== chatbox, insert immediately after promptPill
      if (promptPill && promptPill !== chatbox && chatbox.contains(promptPill)) {
        if (promptPill.nextElementSibling !== usageLineEl) {
          promptPill.after(usageLineEl)
        }
      } else if (promptPill && promptPill.parentElement && promptPill.parentElement !== document.body && promptPill.parentElement !== document.documentElement) {
        if (promptPill.nextElementSibling !== usageLineEl) {
          promptPill.after(usageLineEl)
        }
      } else {
        if (usageLineEl.parentElement !== chatbox || chatbox.lastElementChild !== usageLineEl) {
          chatbox.appendChild(usageLineEl)
        }
      }
    }
  }

  function updateUsageBar(percentage) {
    if (percentage >= 90) {
      currentUsage = { percentage, level: 'critical' }
    } else if (percentage >= 70) {
      currentUsage = { percentage, level: 'warning' }
    } else {
      currentUsage = { percentage, level: 'normal' }
    }

    // Attach inline usage line to chat input container
    attachUsageLine()

    // Render updated values in the inline usage line
    if (usageLineEl) {
      renderUsageLineHtml(percentage)
      setupUsageLineListeners()
    }

    // Send to background for popup display
    try {
      chrome.runtime.sendMessage({
        type: 'UPDATE_TOKEN_USAGE',
        platform: PLATFORM,
        sessionPct: percentage,
        percentage: percentage,
        statusText: `~${formatNumber(totalTokensEstimated)} TOKENS EST.`,
      }).catch(() => { })
    } catch (e) {
      // Ignore context invalidated
    }
  }

  // ===== Token Estimation =====
  let estimateTokensDebounceTimer = null
  function debouncedEstimateTokens(delay = 800) {
    if (estimateTokensDebounceTimer) clearTimeout(estimateTokensDebounceTimer)
    estimateTokensDebounceTimer = setTimeout(() => {
      estimateTokens()
    }, delay)
  }

  function startTokenEstimation() {
    // Observe DOM changes to re-estimate tokens
    const observer = new MutationObserver((mutations) => {
      // Ignore mutations on our own overlays to prevent infinite loops
      const causedBySelf = mutations.some(mut => {
        const target = mut.target
        if (!target) return false
        return (
          (target.id && target.id.includes('markitdown')) ||
          (target.className && typeof target.className === 'string' && target.className.includes('markitdown')) ||
          (target.closest && target.closest('.markitdown-overlay'))
        )
      })
      if (!causedBySelf) {
        debouncedEstimateTokens(800)
      }
    })

    const startObserving = () => {
      const conversationArea =
        document.querySelector('[class*="conversation"]') ||
        document.querySelector('main') ||
        document.body

      observer.observe(conversationArea, {
        childList: true,
        subtree: true,
        characterData: true,
      })

      // Initial estimation
      estimateTokens()
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserving)
    } else {
      setTimeout(startObserving, 1500)
    }
  }

  function extractQuickGeminiText() {
    const selectors = [
      'user-query',
      'message-content',
      'user-query-content',
      '.query-text',
      '.message-content',
      '.model-response-text'
    ]
    const nodes = document.querySelectorAll(selectors.join(', '))
    if (!nodes.length) return ''
    let text = ''
    for (const node of nodes) {
      text += (node.textContent || '') + '\n'
    }
    return text
  }

  function estimateTokens() {
    const allText = extractQuickGeminiText()
    if (!allText) return
    totalTokensEstimated = TokenCounter.estimateTokens(allText)

    const { percentage } = TokenCounter.getUsagePercentage(totalTokensEstimated, GEMINI_TOKEN_LIMIT)
    updateUsageBar(percentage)
  }



  // ===== Chat Scraping =====
  function scrapeMessages() {
    const messages = []

    function cleanAndExtract(el) {
      if (!el) return null
      const clone = el.cloneNode(true)
      
      // Clean buttons safely (preserve content-carrying buttons like DALL-E prompts)
      clone.querySelectorAll('button').forEach(btn => {
        const btnText = (btn.innerText || btn.textContent || '').trim().toLowerCase();
        if (
          btnText === 'copy' ||
          btnText === 'copy code' ||
          btnText === 'share' ||
          btnText === 'regenerate' ||
          btnText === 'read aloud' ||
          btn.classList.contains('markitdown-export-btn') ||
          (btn.querySelector('svg') && btnText.length === 0)
        ) {
          btn.remove();
        } else {
          const span = document.createElement('span');
          span.innerHTML = btn.innerHTML;
          btn.parentNode.replaceChild(span, btn);
        }
      });

      // Remove other elements, including screen-reader-only text elements
      clone.querySelectorAll('script, style, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought, .sr-only, .visually-hidden, [class*="sr-only"], [class*="visually-hidden"]').forEach(el => el.remove())

      // Filter out dynamic tool execution logs/badges that pollute the conversational HTML/text
      clone.querySelectorAll('div, span, button, details').forEach(item => {
        // Prevent deleting parent containers or paragraphs by only removing leaf elements or specific details/buttons
        if (item.children.length > 0 && item.tagName !== 'DETAILS' && item.tagName !== 'BUTTON') {
          return
        }

        const txt = item.innerText || item.textContent || ''
        if (
          (txt.includes('Ran ') && (txt.includes('command') || txt.includes('script') || txt.includes('tool'))) ||
          txt.includes('created a file') ||
          txt.includes('read a file') ||
          txt.includes('Document · PDF') ||
          txt.includes('Download') ||
          txt.includes('Used Google Search') ||
          txt.includes('Searched Google') ||
          txt.includes('Used tool') ||
          txt.includes('Used Python') ||
          (txt.includes('Searched ') && txt.includes('site')) ||
          txt.includes('DALL-E') ||
          txt.includes('Architected professional') ||
          txt.includes('Orchestrated comprehensive')
        ) {
          item.remove()
        }
      })

      const text = ChatExporter.extractCleanText(clone)
      const html = clone.innerHTML
      return { text, html }
    }

    // Modern Gemini uses custom tags <user-query> and <message-content>
    const selectors = [
      'user-query',
      'message-content',
      'user-query-content',
      '.query-text',
      '.message-content',
      '.model-response-text',
      '[class*="user-query"]',
      '[class*="model-response"]',
      '[class*="response-container"]',
      '[class*="response-content"]',
      '[class*="query"]'
    ]

    let nodes = Array.from(document.querySelectorAll(selectors.join(', ')))

    // Filter out parent nodes of matched nodes to avoid extracting nested content twice
    nodes = nodes.filter(node => {
      return !nodes.some(otherNode => node !== otherNode && node.contains(otherNode))
    })

    nodes.forEach((node) => {
      // Extract image URLs from the LIVE DOM (before clone) where src is fully resolved
      const images = []
      
      // Helper to validate and add image source
      const addScrapedSrc = (src, imgEl = null) => {
        if (!src) return
        
        // Skip spacer GIFs and tiny icons
        if (
          src.startsWith('data:image/gif') || 
          src.startsWith('data:image/svg') || 
          (src.startsWith('data:image') && src.length < 100)
        ) {
          return
        }

        // Try canvas conversion for ANY loaded image element (blob, https, etc.)
        if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = imgEl.naturalWidth || imgEl.width || 512
            canvas.height = imgEl.naturalHeight || imgEl.height || 512
            const ctx = canvas.getContext('2d')
            ctx.drawImage(imgEl, 0, 0)
            const base64 = canvas.toDataURL('image/png')
            if (base64 && base64.length > 100) {
              images.push(base64)
              return
            }
          } catch (e) {
            // Canvas tainted by CORS — fall through to push raw URL
          }
        }
        
        if (src.length > 10) {
          images.push(src)
        }
      }

      // 1. Check img tags
      node.querySelectorAll('img').forEach((img) => {
        // Prioritize lazy-load attributes over spacer src
        const src = img.getAttribute('data-src') || 
                    img.getAttribute('data-original') || 
                    img.src || 
                    ''
        addScrapedSrc(src, img)
      })
      
      // 2. Check picture source tags
      node.querySelectorAll('picture source').forEach((source) => {
        const srcset = source.getAttribute('srcset')
        if (srcset) {
          const src = srcset.split(',')[0].trim().split(/\s+/)[0]
          addScrapedSrc(src)
        }
      })

      // 3. Check background-images (inline + computed)
      node.querySelectorAll('*').forEach((el) => {
        const style = el.getAttribute('style')
        if (style && style.includes('background-image')) {
          const match = style.match(/background-image:\s*url\((['"]?)(.*?)\1\)/)
          if (match && match[2]) {
            addScrapedSrc(match[2])
          }
        } else if (el.className && typeof el.className === 'string' && el.className.includes('bg-')) {
          try {
            const bg = window.getComputedStyle(el).backgroundImage
            if (bg && bg !== 'none' && bg.startsWith('url(')) {
              const match = bg.match(/url\((['"]?)(.*?)\1\)/)
              if (match && match[2]) {
                addScrapedSrc(match[2])
              }
            }
          } catch (e) {}
        }
      })

      // 4. Check canvas elements
      node.querySelectorAll('canvas').forEach((canvas) => {
        try {
          const dataUrl = canvas.toDataURL('image/png')
          if (dataUrl && dataUrl.length > 100) {
            images.push(dataUrl)
          }
        } catch (e) {}
      })

      const res = cleanAndExtract(node)
      if (!res || ((!res.text || res.text.trim().length < 2) && images.length === 0)) return

      // Determine role
      let role = 'assistant'
      const isUser = node.matches('user-query') ||
        node.closest('user-query') !== null ||
        node.matches('user-query-content') ||
        node.closest('user-query-content') !== null ||
        node.matches('.query-text') ||
        node.closest('.query-text') !== null ||
        node.matches('[class*="user-query"]') ||
        node.closest('[class*="user-query"]') !== null ||
        (node.className && typeof node.className === 'string' && node.className.toLowerCase().includes('user-query')) ||
        (node.closest('[class*="query"]') !== null)

      if (isUser) {
        role = 'user'
      }

      messages.push({ role, content: res.text || '', htmlContent: res.html || '', images })
    })

    return dedupeMessages(messages)
  }

  function dedupeMessages(messages) {
    const seen = new Set()
    let emptyCount = 0
    return messages.filter((msg) => {
      // If content is empty, generate a unique key to prevent eating separate empty turns
      const contentKey = msg.content.trim().length === 0 
        ? `empty-turn-${emptyCount++}` 
        : msg.content.substring(0, 100)
        
      const imgHash = msg.images && msg.images.length > 0 ? msg.images.join('|').substring(0, 50) : ''
      const key = msg.role + ':' + contentKey + ':' + imgHash
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }

  // ===== Export Buttons =====
  function injectExportButtons() {
    const tryInject = () => {
      // Remove any standalone export bar outside the unified card
      const standalone = document.getElementById('markitdown-export-group')
      if (standalone && (!usageLineEl || !usageLineEl.contains(standalone))) {
        standalone.remove()
      }
      attachUsageLine()
    }

    // Try injecting periodically as Gemini dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
    tryInject()
  }

  async function convertImagesToBase64(messages) {
    for (const msg of messages) {
      if (msg.images) {
        for (let i = 0; i < msg.images.length; i++) {
          const src = msg.images[i]
          // Skip images already in base64 data URI format
          if (src.startsWith('data:')) continue
          
          // Method 1: Direct fetch (works for same-origin and permissive CORS)
          try {
            const res = await fetch(src);
            if (res.ok) {
              const blob = await res.blob();
              const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
              });
              if (base64 && base64.length > 100) {
                msg.images[i] = base64;
                continue;
              }
            }
          } catch (e) {
            // Direct fetch failed (CORS), try next method
          }

          // Method 2: New Image with crossOrigin + canvas
          try {
            const base64 = await new Promise((resolve, reject) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                try {
                  const canvas = document.createElement('canvas');
                  canvas.width = img.naturalWidth;
                  canvas.height = img.naturalHeight;
                  const ctx = canvas.getContext('2d');
                  ctx.drawImage(img, 0, 0);
                  resolve(canvas.toDataURL('image/png'));
                } catch (e) {
                  reject(e);
                }
              };
              img.onerror = reject;
              // Add cache-bust to force CORS re-request
              const separator = src.includes('?') ? '&' : '?';
              img.src = src + separator + '_markitdown_cors=1';
            });
            if (base64 && base64.length > 100) {
              msg.images[i] = base64;
              continue;
            }
          } catch (e) {
            // crossOrigin Image failed, try service worker
          }

          // Method 3: Service worker proxy (bypasses CORS entirely)
          try {
            const base64 = await new Promise((resolve, reject) => {
              chrome.runtime.sendMessage(
                { type: 'FETCH_IMAGE_AS_BASE64', url: src },
                (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                  } else if (response && response.success) {
                    resolve(response.base64);
                  } else {
                    reject(new Error(response?.error || 'Unknown error'));
                  }
                }
              );
            });
            if (base64 && base64.length > 100) {
              msg.images[i] = base64;
            }
          } catch (e) {
            console.warn('MarkItDown: All image conversion methods failed for', src);
          }
        }
      }
    }
    return messages;
  }

  function setExportButtonsLoading(isLoading) {
    const buttons = document.querySelectorAll('.markitdown-export-btn, .gemini-btn, #markitdown-export-md, #markitdown-export-pdf, #markitdown-export-custom')
    buttons.forEach(btn => {
      if (isLoading) {
        btn.classList.add('loading')
      } else {
        btn.classList.remove('loading')
      }
    })
  }

  async function getConversationPayload() {
    let messages = []
    let title = document.title ? document.title.replace(/\s*-\s*Gemini.*$/i, '').trim() : 'Gemini Chat'

    if (typeof GeminiEngine !== 'undefined') {
      const convId = GeminiEngine.getConversationId()
      if (convId) {
        try {
          ChatExporter.showHUD('Fetching Full Chat API...', 'Unpacking RPC chunks & recovering Imagen media...')
          const apiData = await GeminiEngine.fetchConversation(convId)
          if (apiData && Array.isArray(apiData.messages) && apiData.messages.length > 0) {
            messages = apiData.messages
            if (apiData.title) title = apiData.title
            console.log('[MarkItDown] Ingested', messages.length, 'turns via Gemini Native batchexecute engine')
          }
        } catch (apiErr) {
          console.warn('[MarkItDown] Gemini Native API failed, falling back to DOM scraper:', apiErr)
        }
      }
    }

    // Graceful fallback to DOM scraper if API returned no messages
    if (messages.length === 0) {
      ChatExporter.showHUD('Scraping DOM Messages...', 'Scanning conversation DOM turns...')
      messages = scrapeMessages()
      console.log('[MarkItDown] Scraped', messages.length, 'turns via DOM fallback')
    }

    return {
      messages,
      metadata: {
        title: title || 'Gemini Chat',
        platform: 'Gemini',
        url: window.location.href,
        exportedAt: new Date().toISOString()
      }
    }
  }

  async function exportChat(format, options = {}, sendResponse) {
    if (typeof options === 'function') {
      sendResponse = options
      options = {}
    }

    setExportButtonsLoading(true)

    try {
      const { messages, metadata } = await getConversationPayload()

      if (messages.length === 0) {
        showToast('No messages found to export', 'error')
        ChatExporter.hideHUD('No messages found', false)
        if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
        return
      }

      if (format === 'markdown') {
        const imageMode = options.imageMode || 'url'
        await ChatExporter.exportToMarkdown(messages, metadata, { imageMode })
      } else if (format === 'docx' || format === 'word') {
        await ChatExporter.exportToWord(messages, metadata)
      } else if (format === 'png' || format === 'image') {
        await ChatExporter.exportToImage(messages, metadata)
      } else {
        await ChatExporter.exportToPDF(messages, metadata)
      }

      if (sendResponse) sendResponse({ success: true })
    } catch (err) {
      console.error('[MarkItDown] Gemini export error:', err)
      ChatExporter.hideHUD('Export failed: ' + (err.message || 'Unknown error'), false)
      if (sendResponse) sendResponse({ success: false, error: err.message })
    } finally {
      setExportButtonsLoading(false)
    }
  }

  // ===== Custom Export (Preview Tab) =====
  async function openCustomExport(sendResponse) {
    setExportButtonsLoading(true)
    ChatExporter.showHUD('Preparing Custom Export...', 'Ingesting conversation & opening editor...')

    try {
      const { messages, metadata } = await getConversationPayload()

      if (messages.length === 0) {
        showToast('No messages found to export', 'error')
        ChatExporter.hideHUD('No messages found', false)
        if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
        return
      }

      chrome.runtime.sendMessage({
        type: 'OPEN_CUSTOM_EXPORT',
        messages: messages,
        metadata: metadata
      }, (response) => {
        if (chrome.runtime.lastError) {
          ChatExporter.hideHUD('Failed to open custom export', false)
          if (sendResponse) sendResponse({ success: false, error: chrome.runtime.lastError.message })
        } else if (response?.success) {
          ChatExporter.hideHUD('Custom export ready in new tab!', true)
          if (sendResponse) sendResponse({ success: true })
        } else {
          ChatExporter.hideHUD('Failed to open custom export', false)
          if (sendResponse) sendResponse({ success: false, error: response?.error })
        }
      })
    } catch (e) {
      console.error('[MarkItDown] Gemini custom export error:', e)
      ChatExporter.hideHUD('Custom export error: ' + (e.message || 'Error'), false)
      if (sendResponse) sendResponse({ success: false, error: e.message })
    } finally {
      setExportButtonsLoading(false)
    }
  }

  // ===== Message Handling =====
  function listenForMessages() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case 'INJECT_MARKDOWN':
          injectMarkdownIntoChat(message.payload)
          sendResponse({ success: true })
          break

        case 'EXPORT_CHAT':
          exportChat(message.format || 'markdown', message.options || {}, sendResponse)
          return true

        case 'CUSTOM_EXPORT':
          openCustomExport(sendResponse)
          return true

        case 'GET_USAGE':
          sendResponse({
            ...currentUsage,
            totalTokens: totalTokensEstimated,
            isEstimated: true,
          })
          break
      }
      return true
    })
  }

  function injectMarkdownIntoChat(markdown) {
    const applyToInput = (input) => {
      if (!input) return false
      if (input.tagName === 'TEXTAREA') {
        input.value = markdown
        input.dispatchEvent(new Event('input', { bubbles: true }))
      } else {
        input.focus()
        try {
          const dataTransfer = new DataTransfer()
          dataTransfer.setData('text/plain', markdown)
          const pasteEvent = new ClipboardEvent('paste', {
            clipboardData: dataTransfer,
            bubbles: true,
            cancelable: true
          })
          input.dispatchEvent(pasteEvent)
          if (!input.textContent.includes(markdown.substring(0, 10))) {
            document.execCommand('insertText', false, markdown)
          }
        } catch (err) {
          document.execCommand('insertText', false, markdown)
        }
      }
      showToast('Markdown injected into chat')
      return true
    }

    // 1. Try primary validated Gemini input
    const primaryInput = findGeminiInput()
    if (primaryInput && applyToInput(primaryInput)) {
      return
    }

    // 2. Fallback selectors
    const inputSelectors = [
      '[contenteditable="true"]',
      'rich-textarea [contenteditable]',
      'textarea',
      '[role="textbox"]',
      '.ql-editor',
    ]

    for (const selector of inputSelectors) {
      const input = document.querySelector(selector)
      if (input && applyToInput(input)) {
        return
      }
    }

    showToast('Could not find chat input', 'error')
  }

  // ===== Utilities =====
  function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K'
    return num.toString()
  }

  function showToast(message, type = 'success') {
    const existing = document.querySelector('.markitdown-toast')
    if (existing) existing.remove()

    const toast = document.createElement('div')
    toast.className = `markitdown-overlay markitdown-toast ${type}`
    toast.textContent = message
    document.body.appendChild(toast)

    setTimeout(() => toast.remove(), 3000)
  }

  // ===== Start =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
