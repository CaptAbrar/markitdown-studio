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

  const PLATFORM = 'gemini'
  const GEMINI_TOKEN_LIMIT = 1000000 // ~1M tokens for Gemini 1.5 Pro
  let usageBarEl = null
  let warningPanelEl = null
  let currentUsage = { percentage: 0, level: 'normal' }
  let totalTokensEstimated = 0
  let warningDismissed = false

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] Gemini content script loaded')
    injectUsageBar()
    startTokenEstimation()
    listenForMessages()
    injectExportButtons()
    checkHandoffPrompt()
    checkPendingInjections()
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

    overlay.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; font-weight: bold; margin-bottom: 6px; color: #10b981; text-transform: uppercase; letter-spacing: 0.08em; font-size: 11px;">
        <span class="markitdown-pulse-block" style="display: inline-block; width: 6px; height: 6px; background-color: #10b981; border-radius: 50%;"></span>
        📄 MULTI-DOCUMENT PIPELINE
      </div>
      <div style="margin-bottom: 14px; color: #e0e0e0; line-height: 1.5; font-size: 11px;">
        Next file ready: <span style="color: #ffffff; font-weight: bold;">"${nextFileName}"</span>
        <br/>
        <span style="color: #848484; font-size: 10px;">${remaining} file${remaining > 1 ? 's' : ''} remaining in queue</span>
      </div>
      <div style="display: flex; gap: 10px;">
        <button id="markitdown-queue-paste-btn" class="markitdown-btn-hover" style="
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
        ">INJECT NEXT FILE</button>
        <button id="markitdown-queue-cancel-btn" class="markitdown-cancel-hover" style="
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
        ">SKIP QUEUE</button>
      </div>
    `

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
  function injectUsageBar() {
    if (document.getElementById('markitdown-usage-bar')) return

    usageBarEl = document.createElement('div')
    usageBarEl.id = 'markitdown-usage-bar'
    usageBarEl.className = 'markitdown-overlay markitdown-usage-bar'
    usageBarEl.innerHTML = `
      <span class="markitdown-usage-label">GEMINI (EST.)</span>
      <div class="markitdown-usage-track">
        <div class="markitdown-usage-fill" style="width: 0%"></div>
      </div>
      <span class="markitdown-usage-pct">—</span>
      <button class="markitdown-usage-close" title="Hide">&times;</button>
    `

    document.body.appendChild(usageBarEl)

    usageBarEl.querySelector('.markitdown-usage-close').addEventListener('click', () => {
      usageBarEl.style.display = 'none'
    })
  }

  function updateUsageBar(percentage) {
    if (!usageBarEl) return

    usageBarEl.style.display = ''
    const fill = usageBarEl.querySelector('.markitdown-usage-fill')
    const pct = usageBarEl.querySelector('.markitdown-usage-pct')

    fill.style.width = Math.min(percentage, 100) + '%'
    fill.classList.remove('warning', 'critical')

    if (percentage >= 90) {
      fill.classList.add('critical')
      currentUsage = { percentage, level: 'critical' }
    } else if (percentage >= 70) {
      fill.classList.add('warning')
      currentUsage = { percentage, level: 'warning' }
    } else {
      currentUsage = { percentage, level: 'normal' }
    }

    pct.textContent = percentage.toFixed(1) + '%'

    // Send to background for popup display
    try {
      chrome.runtime.sendMessage({
        type: 'UPDATE_TOKEN_USAGE',
        platform: PLATFORM,
        percentage,
        statusText: `~${formatNumber(totalTokensEstimated)} TOKENS EST.`,
      }).catch(() => { })
    } catch (e) {
      // Ignore context invalidated
    }

    // Show warning at 90%
    if (percentage >= 90 && !warningDismissed) {
      showWarningPanel()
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

  // ===== 90% Warning Panel =====
  function showWarningPanel() {
    if (warningPanelEl) return

    warningPanelEl = document.createElement('div')
    warningPanelEl.id = 'markitdown-warning-panel'
    warningPanelEl.className = 'markitdown-overlay markitdown-warning-panel'
    warningPanelEl.innerHTML = `
      <div class="markitdown-warning-header">
        <span class="markitdown-warning-title">⚠ ESTIMATED TOKEN LIMIT ~90%</span>
        <button class="markitdown-dismiss-btn" id="markitdown-dismiss-warning">&times;</button>
      </div>
      <p class="markitdown-warning-body">
        Estimated ~${formatNumber(totalTokensEstimated)} of ~${formatNumber(GEMINI_TOKEN_LIMIT)} tokens used.
        Generate a summary to continue in another LLM or new session.
      </p>
      <div class="markitdown-prompt-row">
        <select class="markitdown-prompt-select" id="markitdown-context-select">
          <option value="normal">General</option>
          <option value="study">Study / Research</option>
          <option value="examPrep">Exam-prep</option>
          <option value="devProjects">Dev Focused Projects</option>
        </select>
      </div>
      <button class="markitdown-copy-btn" id="markitdown-copy-prompt">
        📋 COPY SUMMARY PROMPT
      </button>
    `

    document.body.appendChild(warningPanelEl)

    warningPanelEl.querySelector('#markitdown-dismiss-warning').addEventListener('click', () => {
      warningPanelEl.remove()
      warningPanelEl = null
      warningDismissed = true
    })

    warningPanelEl.querySelector('#markitdown-copy-prompt').addEventListener('click', () => {
      const context = warningPanelEl.querySelector('#markitdown-context-select').value
      const prompt = SummaryPrompts.getPrompt(context)

      navigator.clipboard.writeText(prompt).then(() => {
        const btn = warningPanelEl.querySelector('#markitdown-copy-prompt')
        btn.textContent = '✓ COPIED!'
        setTimeout(() => {
          btn.innerHTML = '📋 COPY SUMMARY PROMPT'
        }, 2000)
      })
    })
  }

  // ===== Chat Scraping =====
  function scrapeMessages() {
    const messages = []

    function cleanAndExtract(el) {
      if (!el) return null
      const clone = el.cloneNode(true)
      
      // Remove all scripts, styles, buttons, icons, overlays, and artifact blocks
      clone.querySelectorAll('script, style, button, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought').forEach(el => el.remove())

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
          txt.includes('Used tool')
        ) {
          item.remove()
        }
      })

      const text = ChatExporter.extractCleanText(clone)
      const html = clone.innerHTML
      return { text, html }
    }

    // Try specific Gemini selectors first
    const queryEls = document.querySelectorAll(
      '[class*="query"], [class*="user-query"], .query-text'
    )
    const responseEls = document.querySelectorAll(
      '[class*="model-response"], [class*="response-container"], .model-response-text'
    )

    if (queryEls.length > 0 || responseEls.length > 0) {
      // Interleave queries and responses
      const maxLen = Math.max(queryEls.length, responseEls.length)
      for (let i = 0; i < maxLen; i++) {
        if (i < queryEls.length) {
          const res = cleanAndExtract(queryEls[i])
          if (res && res.text) messages.push({ role: 'user', content: res.text, htmlContent: res.html })
        }
        if (i < responseEls.length) {
          const res = cleanAndExtract(responseEls[i])
          if (res && res.text) messages.push({ role: 'assistant', content: res.text, htmlContent: res.html })
        }
      }
    }

    // Fallback: generic message containers
    if (messages.length === 0) {
      const turnEls = document.querySelectorAll(
        '[class*="turn"], [class*="message"], [class*="content-container"]'
      )

      turnEls.forEach((el) => {
        const res = cleanAndExtract(el)
        if (!res || !res.text || res.text.length < 3) return

        const classes = (el.className || '').toLowerCase()
        const role =
          classes.includes('query') || classes.includes('user') ? 'user' : 'assistant'

        messages.push({ role, content: res.text, htmlContent: res.html })
      })
    }

    return dedupeMessages(messages)
  }

  function dedupeMessages(messages) {
    const seen = new Set()
    return messages.filter((msg) => {
      const key = msg.role + ':' + msg.content.substring(0, 100)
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
      group.innerHTML = `
        <button class="markitdown-export-btn" id="markitdown-export-md">MD</button>
        <button class="markitdown-export-btn" id="markitdown-export-pdf">PDF</button>
      `
      
      // Inject at the very top of the chatbox container
      chatbox.insertBefore(group, chatbox.firstChild)

      group.querySelector('#markitdown-export-md').addEventListener('click', () => exportChat('markdown'))
      group.querySelector('#markitdown-export-pdf').addEventListener('click', () => exportChat('pdf'))
    }

    // Try injecting periodically as Gemini dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
  }

  function exportChat(format) {
    const messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      return
    }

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
