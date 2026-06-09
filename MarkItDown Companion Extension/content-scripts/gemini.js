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
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return true
    }
    try {
      const targets = [document.body, document.documentElement]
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
            return brightness < 120
          }
        }
      }
    } catch (e) {}
    return false
  }

  function injectUsageLine() {
    if (document.getElementById('markitdown-usage-line')) {
      usageLineEl = document.getElementById('markitdown-usage-line')
      return
    }

    usageLineEl = document.createElement('div')
    usageLineEl.id = 'markitdown-usage-line'

    renderUsageLineHtml(0)
    setupUsageLineListeners()
  }

  function renderUsageLineHtml(percentage) {
    if (!usageLineEl) return

    const pctText = percentage.toFixed(1) + '%'
    const fillWidth = Math.min(percentage, 100)

    usageLineEl.replaceChildren();

    const seg = createSafeElement('div', {
      class: 'markitdown-inline-seg',
      style: 'gap: 4px;'
    }, [
      createSafeElement('div', { class: 'markitdown-inline-row' }, [
        createSafeElement('span', {
          class: 'markitdown-inline-label',
          style: 'font-size: 13px !important; font-weight: bold;'
        }, ['GEMINI ( Estimated Token )']),
        createSafeElement('span', {
          class: 'markitdown-inline-pct',
          style: 'font-size: 15px !important; font-weight: bold;'
        }, [pctText])
      ]),
      createSafeElement('div', {
        class: 'markitdown-inline-track',
        style: 'height: 6px !important;'
      }, [
        createSafeElement('div', {
          class: 'markitdown-inline-fill session-fill',
          style: `width: ${fillWidth}%`
        })
      ]),
      createSafeElement('div', {
        class: 'markitdown-inline-reset',
        style: 'color: var(--mid-fg); font-size: 12px !important; font-weight: 500;'
      }, [`~${formatNumber(totalTokensEstimated)} / ~${formatNumber(GEMINI_TOKEN_LIMIT)} TOKENS ( Daily Limit )`])
    ]);

    const refreshBtn = createSafeElement('button', {
      class: 'markitdown-inline-refresh',
      title: 'Refresh usage',
      style: 'width: 24px; height: 24px;'
    });
    
    // SVG element creation
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 12 12');
    svg.setAttribute('fill', 'none');

    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M11 6A5 5 0 1 1 6 1');
    path1.setAttribute('stroke', 'currentColor');
    path1.setAttribute('stroke-width', '1.7');
    path1.setAttribute('stroke-linecap', 'round');

    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M6 0.5 9.5 0 9.5 3.5Z');
    path2.setAttribute('fill', 'currentColor');

    svg.appendChild(path1);
    svg.appendChild(path2);
    refreshBtn.appendChild(svg);

    usageLineEl.appendChild(seg);
    usageLineEl.appendChild(refreshBtn);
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

  function attachUsageLine() {
    // Find Gemini's chat input text area
    const inputEl = document.querySelector('textarea, [contenteditable="true"], [role="textbox"]')
    if (!inputEl) return

    // Find the main chatbox wrapper (form, or container with prompt/input class)
    const chatbox = inputEl.closest('form') || 
                    inputEl.closest('[class*="input-area"]') ||
                    inputEl.closest('[class*="prompt"]') ||
                    inputEl.closest('[class*="input"]') ||
                    inputEl.parentElement

    if (!chatbox) return

    injectUsageLine()

    // Append it inside the chatbox container at the bottom
    if (usageLineEl) {
      // Keep theme variables correctly aligned by applying theme-dark dynamically
      if (isDarkMode()) {
        usageLineEl.classList.add('theme-dark')
      } else {
        usageLineEl.classList.remove('theme-dark')
      }

      // Force a clean Sans-Serif font-family stack
      usageLineEl.style.setProperty(
        'font-family', 
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", 
        'important'
      )

      if (chatbox.contains(inputEl) && usageLineEl.parentElement !== chatbox) {
        chatbox.appendChild(usageLineEl)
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
        estimateTokens()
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

  function estimateTokens() {
    const messages = scrapeMessages()
    const allText = messages.map((m) => m.content).join('\n')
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

      // Filter out redundant accessibility labels ("You said:", "Gemini said:") that don't have .sr-only class
      const tw = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT, null, false);
      const textNodesToRemove = [];
      let textNode;
      while (textNode = tw.nextNode()) {
        const t = textNode.nodeValue.trim().toLowerCase();
        if (/^(you|chatgpt|claude|gemini|assistant)\s+said:?$/.test(t)) {
          textNodesToRemove.push(textNode);
        }
      }
      textNodesToRemove.forEach(n => {
        const p = n.parentElement;
        n.remove();
        if (p && p.textContent.trim() === '' && p !== clone) {
          p.remove();
        }
      });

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
      if (document.getElementById('markitdown-export-group')) return

      // Find the text input area
      const inputEl = document.querySelector('textarea, [contenteditable="true"], [role="textbox"]')
      if (!inputEl) return

      // Find the main chatbox wrapper (form, or container with prompt/input class)
      const chatbox = inputEl.closest('form') || 
                      inputEl.closest('[class*="input-area"]') ||
                      inputEl.closest('[class*="prompt"]') ||
                      inputEl.closest('[class*="input"]') ||
                      inputEl.parentElement

      if (!chatbox) return

      const group = document.createElement('div')
      group.id = 'markitdown-export-group'
      group.className = 'markitdown-overlay markitdown-export-group'
      group.replaceChildren();

      const mdBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-md'
      }, ['MD']);

      const pdfBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-pdf'
      }, ['PDF']);

      const customBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-custom'
      }, ['CUSTOM']);

      group.appendChild(mdBtn);
      group.appendChild(pdfBtn);
      group.appendChild(customBtn);
      
      // Inject at the very top of the chatbox container
      chatbox.insertBefore(group, chatbox.firstChild)

      group.querySelector('#markitdown-export-md').addEventListener('click', () => exportChat('markdown'))
      group.querySelector('#markitdown-export-pdf').addEventListener('click', () => exportChat('pdf'))
      group.querySelector('#markitdown-export-custom').addEventListener('click', () => openCustomExport())
    }

    // Try injecting periodically as Gemini dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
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

  async function exportChat(format) {
    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      return
    }

    messages = await convertImagesToBase64(messages)

    const metadata = {
      title: document.title || 'Gemini Chat',
      platform: 'Gemini',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
    }

    if (format === 'markdown') {
      const md = ChatExporter.exportToMarkdown(messages, metadata)
      ChatExporter.downloadContent(md, `gemini-chat-${Date.now()}.md`)
      showToast('Exported as Markdown')
    } else {
      ChatExporter.exportToPDF(messages, metadata)
      showToast('PDF export opened')
    }
  }

  // ===== Custom Export (Preview Tab) =====
  async function openCustomExport() {
    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      return
    }

    messages = await convertImagesToBase64(messages)

    const metadata = {
      title: document.title || 'Gemini Chat',
      platform: 'Gemini',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
    }

    try {
      chrome.runtime.sendMessage({
        type: 'OPEN_CUSTOM_EXPORT',
        messages: messages,
        metadata: metadata
      }, (response) => {
        if (chrome.runtime.lastError) {
          showToast('Failed to open custom export', 'error')
        } else if (response?.success) {
          showToast('Custom export opened in new tab')
        }
      })
    } catch (e) {
      showToast('Failed to open custom export', 'error')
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
          exportChat(message.format || 'markdown')
          sendResponse({ success: true })
          break

        case 'CUSTOM_EXPORT':
          openCustomExport()
          sendResponse({ success: true })
          break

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
    // Gemini's input area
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
        showToast('Markdown injected into chat')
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
