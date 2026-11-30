/**
 * MarkItDown Companion — ChatGPT Content Script
 * Features:
 *   - Chat export (scrapes DOM for messages)
 *   - Markdown file injection into chat input
 *   - Export buttons in the header
 *   - No token tracking (ChatGPT uses a different billing model)
 */

;(function () {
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

  function createOpenAiSvg() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '12')
    svg.setAttribute('height', '12')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '1.8')
    svg.setAttribute('stroke-linecap', 'round')
    svg.setAttribute('stroke-linejoin', 'round')
    svg.style.flexShrink = '0'

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '2.5')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', 'M12 2a4.5 4.5 0 0 0-4.4 3.6A4.5 4.5 0 0 0 3.2 9.5a4.5 4.5 0 0 0 .9 5.6 4.5 4.5 0 0 0 3.5 3.7 4.5 4.5 0 0 0 4.4 3.2 4.5 4.5 0 0 0 4.4-3.2 4.5 4.5 0 0 0 3.5-3.7 4.5 4.5 0 0 0 .9-5.6 4.5 4.5 0 0 0-4.4-3.9A4.5 4.5 0 0 0 12 2z')
    svg.appendChild(circle)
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

  function formatNumber(num) {
    if (!num) return '0'
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k'
    return String(num)
  }

  const PLATFORM = 'chatgpt'
  const CHATGPT_CONTEXT_LIMIT = 128000 // 128k context window
  let usageLineEl = null
  let totalTokensEstimated = 0
  let lastUrl = location.href

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] ChatGPT content script loaded')
    listenForMessages()
    injectExportButtons()
    checkHandoffPrompt()
    checkPendingInjections()

    setTimeout(estimateTokens, 1500)
    setInterval(estimateTokens, 8000)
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
      '#prompt-textarea',
      'textarea[data-id="root"]',
      '[contenteditable="true"]',
      'div[class*="ProseMirror"]',
      'textarea',
      '[role="textbox"]',
    ]

    for (const selector of inputSelectors) {
      const input = document.querySelector(selector)
      if (input) {
        if (input.tagName === 'TEXTAREA') {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            'value'
          ).set
          nativeInputValueSetter.call(input, markdown)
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

  // ===== High-Fidelity DOM-to-Markdown Serializer (Fallback for Temporary / Unsaved Chats) =====
  function domToMarkdown(rootEl) {
    if (!rootEl) return ''

    function extractCodeLanguage(preEl) {
      const codeEl = preEl.querySelector('code')
      if (codeEl && codeEl.className) {
        const m = String(codeEl.className).match(/language-([a-zA-Z0-9_+#.-]+)/)
        if (m) return m[1]
      }
      // ChatGPT renders a header bar inside <pre> with the language name as the first short label
      const headerLabel = preEl.querySelector('div > span, div:first-child')
      if (headerLabel && !headerLabel.contains(codeEl)) {
        const raw = (headerLabel.textContent || '').replace(/copy code|copy|edit/gi, '').trim()
        if (raw && raw.length <= 24 && /^[a-zA-Z0-9_+#.-]+$/.test(raw)) {
          return raw.toLowerCase()
        }
      }
      return ''
    }

    function serializeChildren(node, ctx) {
      let out = ''
      for (const child of node.childNodes) {
        out += serializeNode(child, ctx)
      }
      return out
    }

    function serializeTable(tableEl, ctx) {
      const rows = []
      tableEl.querySelectorAll('tr').forEach((tr) => {
        const cells = []
        tr.querySelectorAll('th, td').forEach((cell) => {
          const txt = serializeChildren(cell, { ...ctx, inTable: true })
            .replace(/\r?\n+/g, ' ')
            .replace(/\|/g, '\\|')
            .trim()
          cells.push(txt)
        })
        if (cells.length > 0) rows.push(cells)
      })
      if (rows.length === 0) return ''
      const colCount = Math.max(...rows.map((r) => r.length))
      const padRow = (r) => {
        const copy = [...r]
        while (copy.length < colCount) copy.push('')
        return `| ${copy.join(' | ')} |`
      }
      const header = padRow(rows[0])
      const sep = `| ${Array(colCount).fill('---').join(' | ')} |`
      const body = rows.slice(1).map(padRow)
      return `\n\n${[header, sep, ...body].join('\n')}\n\n`
    }

    function serializeList(listEl, ctx) {
      const ordered = listEl.tagName === 'OL'
      const start = parseInt(listEl.getAttribute('start') || '1', 10) || 1
      const depth = ctx.listDepth || 0
      const indent = '  '.repeat(depth)
      const lines = []
      let idx = 0

      for (const child of listEl.children) {
        if (child.tagName !== 'LI') continue
        const marker = ordered ? `${start + idx}. ` : '- '
        idx++
        const content = serializeChildren(child, { ...ctx, listDepth: depth + 1 })
          .replace(/^\n+|\n+$/g, '')
        if (!content) continue
        const itemLines = content.split('\n')
        lines.push(`${indent}${marker}${itemLines[0]}`)
        for (let i = 1; i < itemLines.length; i++) {
          lines.push(itemLines[i].startsWith(indent + '  ') ? itemLines[i] : `${indent}  ${itemLines[i]}`)
        }
      }
      return lines.length > 0 ? `\n${lines.join('\n')}\n` : ''
    }

    function serializeNode(node, ctx = {}) {
      if (!node) return ''
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue || ''
        return ctx.inPre ? text : text.replace(/\u00a0/g, ' ')
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return ''

      const tag = node.tagName.toUpperCase()

      // Skip hidden/non-content elements
      if (
        tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
        tag === 'SVG' || tag === 'CANVAS' || tag === 'VIDEO' || tag === 'AUDIO'
      ) {
        return ''
      }

      // KaTeX math blocks
      if (node.classList?.contains('katex-display') || node.classList?.contains('katex')) {
        const annotation = node.querySelector('annotation[encoding="application/x-tex"], annotation')
        if (annotation && annotation.textContent) {
          const tex = annotation.textContent.trim()
          const isDisplay = node.classList.contains('katex-display') || !!node.closest('.katex-display')
          return isDisplay ? `\n\n$$\n${tex}\n$$\n\n` : `$${tex}$`
        }
      }

      switch (tag) {
        case 'BR':
          return ctx.inTable ? ' ' : '\n'
        case 'HR':
          return '\n\n---\n\n'
        case 'H1':
        case 'H2':
        case 'H3':
        case 'H4':
        case 'H5':
        case 'H6': {
          const level = Number(tag[1])
          const headingText = serializeChildren(node, ctx).trim()
          return headingText ? `\n\n${'#'.repeat(level)} ${headingText}\n\n` : ''
        }
        case 'PRE': {
          const lang = extractCodeLanguage(node)
          const codeEl = node.querySelector('code')
          const rawCode = (codeEl ? codeEl.textContent : node.textContent) || ''
          const cleaned = rawCode.replace(/^\n+|\n+$/g, '')
          const fence = cleaned.includes('```') ? '~~~~' : '```'
          return `\n\n${fence}${lang}\n${cleaned}\n${fence}\n\n`
        }
        case 'CODE': {
          if (node.closest('pre')) return node.textContent || ''
          const inline = (node.textContent || '').replace(/\r?\n/g, ' ')
          if (!inline) return ''
          const ticks = inline.includes('`') ? '``' : '`'
          const pad = inline.startsWith('`') || inline.endsWith('`') ? ' ' : ''
          return `${ticks}${pad}${inline}${pad}${ticks}`
        }
        case 'STRONG':
        case 'B': {
          const inner = serializeChildren(node, ctx).trim()
          return inner ? `**${inner}**` : ''
        }
        case 'EM':
        case 'I': {
          const inner = serializeChildren(node, ctx).trim()
          return inner ? `*${inner}*` : ''
        }
        case 'DEL':
        case 'S': {
          const inner = serializeChildren(node, ctx).trim()
          return inner ? `~~${inner}~~` : ''
        }
        case 'A': {
          const href = node.getAttribute('href') || ''
          const label = serializeChildren(node, ctx).trim()
          if (!label) return ''
          if (/^https?:\/\//i.test(href)) {
            return `[${label.replace(/([[\]])/g, '\\$1')}](${href})`
          }
          return label
        }
        case 'BLOCKQUOTE': {
          const inner = serializeChildren(node, ctx).trim()
          if (!inner) return ''
          return `\n\n${inner.split('\n').map((l) => `> ${l}`).join('\n')}\n\n`
        }
        case 'UL':
        case 'OL':
          return serializeList(node, ctx)
        case 'TABLE':
          return serializeTable(node, ctx)
        case 'P': {
          const inner = serializeChildren(node, ctx).trim()
          return inner ? `\n\n${inner}\n\n` : ''
        }
        case 'IMG':
          // Images are extracted separately from the live DOM with canvas/base64 capture
          return ''
        case 'DIV':
        case 'SECTION':
        case 'ARTICLE': {
          const inner = serializeChildren(node, ctx)
          return inner.trim() ? `\n${inner}\n` : ''
        }
        default:
          return serializeChildren(node, ctx)
      }
    }

    let md = serializeNode(rootEl, {})
    md = md
      .replace(/^(You|ChatGPT|Assistant) said:[\s\r\n]*/i, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

    if (typeof ChatGPTEngine !== 'undefined' && typeof ChatGPTEngine.normalizeMathDelimiters === 'function') {
      md = ChatGPTEngine.normalizeMathDelimiters(md)
    }
    return md
  }

  // ===== Chat Scraping (DOM Fallback) =====
  function scrapeMessages() {
    const messages = []

    const turnSelectors = [
      'article[data-testid*="conversation-turn"]',
      '[data-testid*="conversation-turn"]',
      '.group\\/conversation-turn',
      '[data-message-author-role]',
      '[class*="ConversationItem"]',
    ]

    const matchedNodes = new Set()
    turnSelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(node => {
        matchedNodes.add(node)
      })
    })

    let turns = Array.from(matchedNodes).filter(node => {
      return !Array.from(matchedNodes).some(otherNode => {
        return node !== otherNode && otherNode.contains(node)
      })
    })

    if (turns.length === 0) {
      const fallbackSelectors = [
        '[class*="message"]',
        '[class*="turn"]',
        'article',
        '[data-testid*="conversation"]'
      ]

      const fallbackNodes = new Set()
      fallbackSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(node => {
          fallbackNodes.add(node)
        })
      })

      turns = Array.from(fallbackNodes).filter(node => {
        return !Array.from(fallbackNodes).some(otherNode => {
          return node !== otherNode && otherNode.contains(node)
        })
      })
    }

    if (turns.length === 0) {
      const main = document.querySelector('main') || document.body
      const potentialNodes = main.querySelectorAll('div, p')
      turns = Array.from(potentialNodes).filter(n => {
        const txt = n.textContent || ''
        return txt.trim().length > 10 && n.children.length <= 2
      })
    }

    if (turns.length === 0) {
      return []
    }

    turns.forEach((turn) => {
      const cleanTurn = turn.cloneNode(true)

      // Remove action buttons while keeping meaningful inline buttons
      cleanTurn.querySelectorAll('button').forEach(btn => {
        const btnText = (btn.innerText || btn.textContent || '').trim().toLowerCase()
        if (
          btnText === 'copy' ||
          btnText === 'copy code' ||
          btnText === 'edit' ||
          btnText === 'share' ||
          btnText === 'regenerate' ||
          btnText === 'read aloud' ||
          btnText === 'good response' ||
          btnText === 'bad response' ||
          btnText === 'sources' ||
          btn.classList.contains('markitdown-export-btn') ||
          (btn.querySelector('svg') && btnText.length === 0)
        ) {
          btn.remove()
        } else {
          const span = document.createElement('span')
          span.innerHTML = btn.innerHTML
          btn.parentNode.replaceChild(span, btn)
        }
      })

      // Remove scripts, styles, icons, overlays, and screen-reader-only elements
      cleanTurn.querySelectorAll(
        'script, style, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought, .sr-only, .visually-hidden, [class*="sr-only"], [class*="visually-hidden"]'
      ).forEach(el => el.remove())

      // Remove dynamic tool log badges
      cleanTurn.querySelectorAll('div, span, details').forEach(el => {
        if (el.children.length > 0 && el.tagName !== 'DETAILS') return
        const txt = el.innerText || el.textContent || ''
        if (
          (txt.includes('Ran ') && (txt.includes('command') || txt.includes('script') || txt.includes('tool'))) ||
          txt.includes('created a file') ||
          txt.includes('read a file') ||
          txt.includes('Used Python') ||
          (txt.includes('Searched ') && txt.includes('site'))
        ) {
          el.remove()
        }
      })

      // Extract real content images from the LIVE DOM (skipping tiny icons/avatars)
      const images = []
      const seenImgKeys = new Set()

      const addScrapedSrc = (src, imgEl = null) => {
        if (!src || src.length < 10) return
        if (
          src.startsWith('data:image/gif') ||
          src.startsWith('data:image/svg') ||
          (src.startsWith('data:image') && src.length < 100)
        ) {
          return
        }

        // Skip tiny UI avatars / favicons (< 36px)
        if (imgEl) {
          const alt = (imgEl.getAttribute('alt') || '').toLowerCase()
          if (alt === 'user' || alt.includes('avatar') || alt.includes('profile')) return
          const w = imgEl.naturalWidth || imgEl.width || 0
          const h = imgEl.naturalHeight || imgEl.height || 0
          if (w > 0 && h > 0 && w <= 36 && h <= 36) return
        }

        if (seenImgKeys.has(src)) return
        seenImgKeys.add(src)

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
          } catch {
            // Canvas tainted by CORS — keep raw URL for convertImagesToBase64
          }
        }

        images.push(src)
      }

      turn.querySelectorAll('img').forEach((img) => {
        const src = img.currentSrc || img.getAttribute('data-src') || img.getAttribute('data-original') || img.src || ''
        addScrapedSrc(src, img)
      })

      turn.querySelectorAll('picture source').forEach((source) => {
        const srcset = source.getAttribute('srcset')
        if (srcset) {
          const src = srcset.split(',')[0].trim().split(/\s+/)[0]
          addScrapedSrc(src)
        }
      })

      turn.querySelectorAll('canvas').forEach((canvas) => {
        try {
          if (canvas.width <= 36 && canvas.height <= 36) return
          const dataUrl = canvas.toDataURL('image/png')
          if (dataUrl && dataUrl.length > 100) {
            images.push(dataUrl)
          }
        } catch {}
      })

      // Prefer inner markdown/prose container for assistant turns if present
      const markdownRoot = cleanTurn.querySelector('.markdown, .prose, [data-message-author-role]') || cleanTurn
      const text = domToMarkdown(markdownRoot) || ChatExporter.extractCleanText(cleanTurn)
      const html = cleanTurn.innerHTML
      if ((!text || text.trim().length < 1) && images.length === 0) return

      const role = turn.querySelector('[data-message-author-role="user"]') ||
        turn.className?.includes('user') ||
        turn.getAttribute('data-message-author-role') === 'user'
        ? 'user'
        : 'assistant'

      messages.push({ role, content: text, htmlContent: html, images })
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

  // ===== Unified Card (Export Buttons + Context Telemetry) =====
  function injectUsageLine() {
    if (document.getElementById('markitdown-usage-line')) {
      usageLineEl = document.getElementById('markitdown-usage-line')
      return
    }

    usageLineEl = document.createElement('div')
    usageLineEl.id = 'markitdown-usage-line'
    usageLineEl.className = 'markitdown-overlay markitdown-unified-card chatgpt-theme'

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
      class: 'markitdown-export-group chatgpt-theme'
    }, [
      createSafeElement('button', {
        class: 'markitdown-export-btn chatgpt-btn',
        id: 'markitdown-export-md'
      }, [createDocSvg(), ' MD']),
      createSafeElement('button', {
        class: 'markitdown-export-btn chatgpt-btn',
        id: 'markitdown-export-pdf'
      }, [createDocSvg(), ' PDF']),
      createSafeElement('button', {
        class: 'markitdown-export-btn chatgpt-btn',
        id: 'markitdown-export-custom'
      }, [createSlidersSvg(), ' CUSTOM'])
    ]);

    // 2. Divider
    const divider = createSafeElement('div', { class: 'markitdown-unified-divider' });

    // 3. Telemetry segment on the Right (OpenAI Context)
    const telemetrySeg = createSafeElement('div', { class: 'markitdown-telemetry-seg chatgpt-usage' }, [
      createSafeElement('div', { class: 'markitdown-telemetry-header' }, [
        createSafeElement('div', { class: 'markitdown-telemetry-title' }, [
          createOpenAiSvg(),
          createSafeElement('span', {}, ['CHATGPT CONTEXT'])
        ]),
        createSafeElement('span', { class: 'markitdown-inline-pct-badge' }, [pctText])
      ]),
      createSafeElement('div', { class: 'markitdown-telemetry-track' }, [
        createSafeElement('div', { class: 'markitdown-telemetry-fill chatgpt-fill', style: `width: ${fillWidth}%` })
      ]),
      createSafeElement('div', { class: 'markitdown-telemetry-subrow' }, [
        createSafeElement('span', { class: 'markitdown-telemetry-subtext' }, [
          `~${formatNumber(totalTokensEstimated)} / 128k TOKENS · ACTIVE CONTEXT`
        ]),
        createSafeElement('button', { class: 'markitdown-inline-refresh', title: 'Refresh context' }, [createRefreshSvg()])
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

  function extractQuickChatGPTText() {
    const turnSelectors = [
      '[data-testid*="conversation-turn"]',
      '.group\\/conversation-turn',
      '[data-message-author-role]',
      'article'
    ]
    const nodes = document.querySelectorAll(turnSelectors.join(', '))
    if (!nodes.length) return ''
    let text = ''
    for (const node of nodes) {
      text += (node.textContent || '') + '\n'
    }
    return text
  }

  function estimateTokens() {
    try {
      const allText = extractQuickChatGPTText()
      if (!allText) return
      totalTokensEstimated = typeof TokenCounter !== 'undefined'
        ? TokenCounter.estimateTokens(allText)
        : Math.ceil(allText.length / 4)
      const pct = Math.min((totalTokensEstimated / CHATGPT_CONTEXT_LIMIT) * 100, 100)
      renderUsageLineHtml(pct)
      setupUsageLineListeners()
    } catch (e) {
      console.error('[MarkItDown] Error estimating tokens:', e)
    }
  }

  function isValidChatGPTInput(el) {
    if (!el) return false

    // STRICT REJECTION: Never attach inside any code block, code snippet, canvas, conversation turn, or markdown container
    const invalidContainer = el.closest(
      'pre, code, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], article, [data-message-author-role], [data-testid*="conversation-turn"], .markdown, [class*="code-block"], [class*="code_snippet"], [class*="cm-editor"], .monaco-editor, [class*="terminal"], [data-testid*="code"]'
    )
    if (invalidContainer) return false

    return true
  }

  function findChatGPTInput() {
    // Target the main ChatGPT prompt composer specifically
    const composerSelectors = [
      '#prompt-textarea',
      'form textarea#prompt-textarea',
      'form textarea[data-id="root"]',
      'form [contenteditable="true"]',
      'form textarea',
      '[data-testid*="composer"] [contenteditable="true"]',
      '[data-testid*="composer"] textarea',
      '[class*="composer"] [contenteditable="true"]',
      '[class*="composer"] textarea'
    ]

    for (const sel of composerSelectors) {
      const el = document.querySelector(sel)
      if (el && isValidChatGPTInput(el)) {
        return el
      }
    }

    return null
  }

  function attachUsageLine() {
    // If usageLineEl was previously appended into an invalid code/canvas/turn container, remove it immediately
    if (usageLineEl && usageLineEl.parentElement) {
      const invalidParent = usageLineEl.closest(
        'pre, code, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], article, [data-message-author-role], [data-testid*="conversation-turn"], .markdown, [class*="code-block"], [class*="code_snippet"], [class*="cm-editor"], .monaco-editor, [class*="terminal"], [data-testid*="code"]'
      )
      if (invalidParent) {
        usageLineEl.remove()
      }
    }

    const inputEl = findChatGPTInput()
    if (!inputEl) return

    // Ensure the parent chatbox is strictly the composer form or bottom input container
    const chatbox = inputEl.closest('form') || 
                    inputEl.closest('[data-testid*="composer"]') ||
                    inputEl.closest('[class*="composer"]')

    if (!chatbox) return

    // Ensure chatbox itself is never inside a code block, canvas, or message turn
    if (chatbox.closest('pre, code, [class*="canvas"], [data-testid*="canvas"], [id*="canvas"], article, [data-message-author-role], [data-testid*="conversation-turn"], .markdown, [class*="code-block"], [class*="code_snippet"], [class*="cm-editor"], .monaco-editor, [class*="terminal"], [data-testid*="code"]')) {
      return
    }

    injectUsageLine()

    // Sits right below the input area matching Image 3
    if (usageLineEl) {
      const isLight = document.documentElement.classList.contains('light') ||
                      document.body.classList.contains('light') ||
                      document.documentElement.getAttribute('data-mode') === 'light'
      if (isLight) {
        usageLineEl.classList.add('theme-light')
        usageLineEl.classList.remove('theme-dark')
      } else {
        usageLineEl.classList.add('theme-dark')
        usageLineEl.classList.remove('theme-light')
      }

      if (chatbox.contains(inputEl) && (usageLineEl.parentElement !== chatbox || chatbox.lastElementChild !== usageLineEl)) {
        chatbox.appendChild(usageLineEl)
      }
    }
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

    setInterval(tryInject, 1000)
    tryInject()
  }

  function hasExportableImages(messages) {
    if (!Array.isArray(messages)) return false
    return messages.some((m) => {
      if (!m) return false
      if (Array.isArray(m.images) && m.images.length > 0) return true
      if (typeof m.htmlContent === 'string' && m.htmlContent.includes('<img')) return true
      if (typeof m.content === 'string' && /!\[[^\]]*\]\(https?:\/\//i.test(m.content)) return true
      if (Array.isArray(m.contents)) {
        return m.contents.some((b) =>
          (b?.type === 'image' && b.imageUrl) ||
          (b?.type === 'image_group' && b.imageGroup?.images?.length > 0) ||
          (b?.type === 'attachment' && b.attachment?.mime_type?.startsWith('image/') && b.attachment?.url) ||
          (b?.type === 'shopping_card' && (b.shoppingCard?.image || b.shoppingCard?.images?.length > 0))
        )
      }
      return false
    })
  }

  /**
   * Compress oversized data URIs (> 1.8 MB) via offscreen canvas to max 1600px JPEG
   * so chrome.storage.local transfers remain fast while staying razor-sharp in PDF print.
   */
  async function maybeOptimizeDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return dataUrl
    // Skip SVGs, GIFs, and images already under ~1.8MB base64 (~1.35MB binary)
    if (dataUrl.startsWith('data:image/svg') || dataUrl.startsWith('data:image/gif') || dataUrl.length < 1800000) {
      return dataUrl
    }
    try {
      const optimized = await new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          try {
            const maxDim = 1600
            let w = img.naturalWidth || img.width
            let h = img.naturalHeight || img.height
            if (!w || !h) return resolve(dataUrl)
            if (w > maxDim || h > maxDim) {
              const scale = maxDim / Math.max(w, h)
              w = Math.round(w * scale)
              h = Math.round(h * scale)
            }
            const canvas = document.createElement('canvas')
            canvas.width = w
            canvas.height = h
            const ctx = canvas.getContext('2d')
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, w, h)
            ctx.drawImage(img, 0, 0, w, h)
            const jpeg = canvas.toDataURL('image/jpeg', 0.88)
            resolve(jpeg && jpeg.length < dataUrl.length ? jpeg : dataUrl)
          } catch (err) {
            reject(err)
          }
        }
        img.onerror = reject
        img.src = dataUrl
      })
      return optimized || dataUrl
    } catch {
      return dataUrl
    }
  }

  function tryCaptureLiveDomImage(src) {
    try {
      const imgs = document.querySelectorAll('img')
      for (const img of imgs) {
        const cur = img.currentSrc || img.src || ''
        if (!cur || cur !== src) continue
        if (!img.complete || img.naturalWidth === 0) continue
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        const dataUrl = canvas.toDataURL('image/png')
        if (dataUrl && dataUrl.length > 100) return dataUrl
      }
    } catch {
      // Tainted canvas — fall through
    }
    return null
  }

  async function fetchSingleImageAsBase64(src) {
    if (!src || typeof src !== 'string') return src
    if (src.startsWith('data:')) return maybeOptimizeDataUrl(src)

    // Method 0: Already-loaded untainted live DOM <img>
    const domHit = tryCaptureLiveDomImage(src)
    if (domHit) return maybeOptimizeDataUrl(domHit)

    // Method 1: Direct fetch (credentials: 'include' for same-origin chatgpt.com, 'omit' for external signed URLs)
    const isSameOrigin = (() => {
      try { return new URL(src, window.location.href).origin === window.location.origin } catch { return false }
    })()

    for (const credMode of (isSameOrigin ? ['include', 'omit'] : ['omit', 'include'])) {
      try {
        const res = await fetch(src, {
          method: 'GET',
          credentials: credMode,
          mode: isSameOrigin ? 'same-origin' : 'cors'
        })
        if (res.ok) {
          const ct = (res.headers.get('content-type') || '').toLowerCase()
          if (ct.startsWith('image/') || ct.includes('octet-stream')) {
            const blob = await res.blob()
            const base64 = await new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onloadend = () => resolve(reader.result)
              reader.onerror = reject
              reader.readAsDataURL(blob)
            })
            if (typeof base64 === 'string' && base64.startsWith('data:image/') && base64.length > 100) {
              return maybeOptimizeDataUrl(base64)
            }
          }
        }
      } catch {
        // Try next credentials mode or fallback
      }
    }

    // Method 2: Service worker proxy (bypasses CORS via host_permissions, validates image MIME/magic bytes)
    try {
      const base64 = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { type: 'FETCH_IMAGE_AS_BASE64', url: src },
          (response) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message))
            } else if (response && response.success && response.base64) {
              resolve(response.base64)
            } else {
              reject(new Error(response?.error || 'Unknown error'))
            }
          }
        )
      })
      if (typeof base64 === 'string' && base64.startsWith('data:image/') && base64.length > 100) {
        return maybeOptimizeDataUrl(base64)
      }
    } catch {
      // Fall through to crossOrigin Image attempt
    }

    // Method 3: crossOrigin Image + canvas (do NOT mutate signed query params!)
    try {
      const base64 = await new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = img.naturalWidth
            canvas.height = img.naturalHeight
            const ctx = canvas.getContext('2d')
            ctx.drawImage(img, 0, 0)
            resolve(canvas.toDataURL('image/png'))
          } catch (e) {
            reject(e)
          }
        }
        img.onerror = reject
        img.src = src
      })
      if (typeof base64 === 'string' && base64.startsWith('data:image/') && base64.length > 100) {
        return maybeOptimizeDataUrl(base64)
      }
    } catch {
      console.warn('[MarkItDown] Image conversion fell back to original URL:', src)
    }

    return src
  }

  /**
   * Concurrently inline ALL images across msg.images, msg.contents (image, attachment,
   * image_group, shopping_card), and inline markdown images so Vector PDF / Preview
   * renders every image reliably without expired URLs or CORS failures.
   */
  async function convertImagesToBase64(messages) {
    if (!Array.isArray(messages) || messages.length === 0) return messages

    const urlToUpdaters = new Map()
    const registerUrl = (url, updater) => {
      if (!url || typeof url !== 'string' || url.startsWith('data:')) return
      if (!/^https?:\/\//i.test(url)) return
      const list = urlToUpdaters.get(url) || []
      list.push(updater)
      urlToUpdaters.set(url, list)
    }

    const mdImgRe = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g

    for (const msg of messages) {
      if (!msg) continue

      // 1. Flat msg.images[]
      if (Array.isArray(msg.images)) {
        msg.images.forEach((src, i) => {
          registerUrl(src, (b64) => { msg.images[i] = b64 })
        })
      }

      // 2. Structured msg.contents[]
      if (Array.isArray(msg.contents)) {
        for (const blk of msg.contents) {
          if (!blk) continue
          if (blk.type === 'image' && blk.imageUrl) {
            registerUrl(blk.imageUrl, (b64) => { blk.imageUrl = b64 })
          } else if (blk.type === 'attachment' && blk.attachment?.mime_type?.startsWith('image/') && blk.attachment?.url) {
            registerUrl(blk.attachment.url, (b64) => { blk.attachment.url = b64 })
          } else if (blk.type === 'image_group' && Array.isArray(blk.imageGroup?.images)) {
            for (const gImg of blk.imageGroup.images) {
              if (gImg.thumbnailUrl) registerUrl(gImg.thumbnailUrl, (b64) => { gImg.thumbnailUrl = b64 })
              if (gImg.imageUrl) registerUrl(gImg.imageUrl, (b64) => { gImg.imageUrl = b64 })
            }
          } else if (blk.type === 'shopping_card' && blk.shoppingCard) {
            if (blk.shoppingCard.image) {
              registerUrl(blk.shoppingCard.image, (b64) => { blk.shoppingCard.image = b64 })
            }
            if (Array.isArray(blk.shoppingCard.images)) {
              blk.shoppingCard.images.forEach((u, idx) => {
                registerUrl(u, (b64) => { blk.shoppingCard.images[idx] = b64 })
              })
            }
          } else if ((blk.type === 'text' || blk.type === 'markdown') && typeof blk.content === 'string') {
            for (const m of blk.content.matchAll(mdImgRe)) {
              const rawUrl = m[1]
              registerUrl(rawUrl, (b64) => {
                blk.content = blk.content.split(rawUrl).join(b64)
              })
            }
          }
        }
      }

      // 3. Inline markdown images in msg.content
      if (typeof msg.content === 'string' && msg.content.includes('![')) {
        for (const m of msg.content.matchAll(mdImgRe)) {
          const rawUrl = m[1]
          registerUrl(rawUrl, (b64) => {
            msg.content = msg.content.split(rawUrl).join(b64)
          })
        }
      }
    }

    const uniqueUrls = Array.from(urlToUpdaters.keys())
    if (uniqueUrls.length === 0) return messages

    let cursor = 0
    let done = 0
    const concurrency = Math.min(4, uniqueUrls.length)

    const worker = async () => {
      while (cursor < uniqueUrls.length) {
        const url = uniqueUrls[cursor++]
        const b64 = await fetchSingleImageAsBase64(url)
        done++
        if (b64 && b64 !== url && b64.startsWith('data:image/')) {
          const updaters = urlToUpdaters.get(url) || []
          updaters.forEach((fn) => fn(b64))
        }
        if (typeof ChatExporter !== 'undefined' && typeof ChatExporter.updateHUD === 'function') {
          ChatExporter.updateHUD(
            'Embedding High-Res Images...',
            `Loaded ${done} of ${uniqueUrls.length} image${uniqueUrls.length > 1 ? 's' : ''} for offline export...`,
            Math.round((done / uniqueUrls.length) * 90)
          )
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => worker()))
    return messages
  }

  function setExportButtonsLoading(isLoading) {
    const buttons = document.querySelectorAll('.markitdown-export-btn, .chatgpt-btn, #markitdown-export-md, #markitdown-export-pdf, #markitdown-export-custom')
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
    let title = document.title || 'ChatGPT Conversation'

    if (typeof ChatGPTEngine !== 'undefined') {
      const convId = ChatGPTEngine.getConversationId()
      if (convId) {
        try {
          ChatExporter.showHUD('Fetching Full Chat API...', 'Reconstructing active branch & resolving private media...')
          const apiData = await ChatGPTEngine.fetchConversation(convId)
          if (apiData && Array.isArray(apiData.messages) && apiData.messages.length > 0) {
            messages = apiData.messages
            if (apiData.title) title = apiData.title
            console.log('[MarkItDown] Ingested', messages.length, 'turns via ChatGPT Native API engine')
          }
        } catch (apiErr) {
          console.warn('[MarkItDown] ChatGPT Native API failed, falling back to DOM scraper:', apiErr)
        }
      }
    }

    // Graceful fallback to DOM scraper if API returned no messages (e.g. temporary chat)
    if (messages.length === 0) {
      ChatExporter.showHUD('Scraping DOM Messages...', 'Scanning conversation DOM turns...')
      messages = scrapeMessages()
      console.log('[MarkItDown] Scraped', messages.length, 'turns via DOM fallback')
    }

    return {
      messages,
      metadata: {
        title,
        platform: 'ChatGPT',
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
      let { messages, metadata } = await getConversationPayload()

      if (messages.length === 0) {
        showToast('No messages found to export', 'error')
        ChatExporter.hideHUD('No messages found', false)
        if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
        return
      }

      const hasImages = hasExportableImages(messages)
      if (hasImages && format !== 'markdown') {
        ChatExporter.showHUD(
          'Embedding High-Res Images...',
          'Fetching authenticated ChatGPT media so images render cleanly in PDF & exports...'
        )
        messages = await convertImagesToBase64(messages)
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
      console.error('[MarkItDown] ChatGPT export error:', err)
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
      let { messages, metadata } = await getConversationPayload()

      if (messages.length === 0) {
        showToast('No messages found to export', 'error')
        ChatExporter.hideHUD('No messages found', false)
        if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
        return
      }

      if (hasExportableImages(messages)) {
        ChatExporter.showHUD(
          'Embedding High-Res Images...',
          'Fetching authenticated ChatGPT media so images render cleanly in preview & PDF...'
        )
        messages = await convertImagesToBase64(messages)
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
      console.error('[MarkItDown] ChatGPT custom export error:', e)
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
      }
      return true
    })
  }

  function injectMarkdownIntoChat(markdown) {
    // ChatGPT uses a contenteditable div or textarea
    const inputSelectors = [
      '#prompt-textarea',
      'textarea[data-id="root"]',
      '[contenteditable="true"]',
      'div[class*="ProseMirror"]',
      'textarea',
    ]

    for (const selector of inputSelectors) {
      const input = document.querySelector(selector)
      if (input) {
        if (input.tagName === 'TEXTAREA') {
          // Set value and trigger React's synthetic event
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype,
            'value'
          ).set
          nativeInputValueSetter.call(input, markdown)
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
        showToast('Markdown injected into chat')
        return
      }
    }

    showToast('Could not find chat input', 'error')
  }

  // ===== Toast =====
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
