/**
 * MarkItDown Companion — Claude Content Script
 * Features:
 *   - Token usage tracking (intercepts SSE responses)
 *   - Usage bar overlay
 *   - 90% threshold warning with summary prompts
 *   - Chat export (scrapes DOM)
 *   - Markdown file injection into chat input
 */

; (function () {
  'use strict'

  const PLATFORM = 'claude'
  let usageBarEl = null
  let warningPanelEl = null
  let currentUsage = { percentage: 0, level: 'normal' }
  let totalTokensUsed = 0
  let warningDismissed = false

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] Claude content script loaded')
    injectUsageBar()
    interceptResponses()
    listenForMessages()
    injectExportButtons()
  }

  // ===== Usage Bar =====
  function injectUsageBar() {
    if (document.getElementById('markitdown-usage-bar')) return

    usageBarEl = document.createElement('div')
    usageBarEl.id = 'markitdown-usage-bar'
    usageBarEl.className = 'markitdown-overlay markitdown-usage-bar'
    usageBarEl.innerHTML = `
      <span class="markitdown-usage-label">CLAUDE</span>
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
        statusText: currentUsage.level === 'critical' ? 'CRITICAL' : 'ACTIVE',
      }).catch(() => { })
    } catch (e) {
      // Ignore extension context invalidated errors
    }

    // Show warning at 90%
    if (percentage >= 90 && !warningDismissed) {
      showWarningPanel()
    }
  }

  // ===== 90% Warning Panel =====
  function showWarningPanel() {
    if (warningPanelEl) return

    warningPanelEl = document.createElement('div')
    warningPanelEl.id = 'markitdown-warning-panel'
    warningPanelEl.className = 'markitdown-overlay markitdown-warning-panel'
    warningPanelEl.innerHTML = `
      <div class="markitdown-warning-header">
        <span class="markitdown-warning-title">⚠ TOKEN LIMIT ~90% REACHED</span>
        <button class="markitdown-dismiss-btn" id="markitdown-dismiss-warning">&times;</button>
      </div>
      <p class="markitdown-warning-body">
        You're approaching Claude's context limit. Generate a summary to continue in another LLM or new session.
      </p>
      <div class="markitdown-prompt-row">
        <select class="markitdown-prompt-select" id="markitdown-context-select">
          <option value="normal">General</option>
          <option value="study">Study / Research</option>
          <option value="coding">Coding / Dev</option>
          <option value="project">Project Mgmt</option>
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

  // ===== Intercept Claude's SSE responses for token data =====
  function interceptResponses() {
    // Monitor all chat text to estimate tokens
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
        estimateFromDOM()
      }
    })

    // Observe the main conversation area
    const startObserving = () => {
      const conversationArea = document.querySelector('[class*="conversation"]') ||
        document.querySelector('main') ||
        document.body
      observer.observe(conversationArea, { childList: true, subtree: true, characterData: true })
    }

    // Wait for page to load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserving)
    } else {
      setTimeout(startObserving, 1000)
    }

    // Also try to intercept fetch for real token data
    const originalFetch = window.fetch
    window.fetch = async function (...args) {
      const response = await originalFetch.apply(this, args)

      try {
        const url = typeof args[0] === 'string' ? args[0] : args[0]?.url
        if (url && (url.includes('/api/') || url.includes('/chat/'))) {
          const clone = response.clone()
          clone.text().then((body) => {
            const usage = TokenCounter.parseClaudeUsage(body)
            if (usage) {
              totalTokensUsed = usage.total
              const limit = TokenCounter.getTokenLimit('claude')
              const { percentage } = TokenCounter.getUsagePercentage(totalTokensUsed, limit)
              updateUsageBar(percentage)
            }
          }).catch(() => { })
        }
      } catch {
        // Silent fail
      }

      return response
    }
  }

  function estimateFromDOM() {
    // Gather all visible message text
    const messages = scrapeMessages()
    const allText = messages.map((m) => m.content).join('\n')
    const estimated = TokenCounter.estimateTokens(allText)

    if (estimated > totalTokensUsed) {
      totalTokensUsed = estimated
    }

    const limit = TokenCounter.getTokenLimit('claude')
    const { percentage } = TokenCounter.getUsagePercentage(totalTokensUsed, limit)
    updateUsageBar(percentage)
  }

  // ===== Chat Scraping =====
  function scrapeMessages() {
    const messages = []

    // Strategy 1: Look for exact known Claude message classes or attributes
    const selectors = [
      '.font-claude-response:not(#markdown-artifact)', 
      '.font-claude-message',
      '[data-testid="user-message"]',
      '.font-user-message',
      '[data-is-user]'
    ]
    let nodes = Array.from(document.querySelectorAll(selectors.join(', ')))

    // Strategy 2: Fallback to prose containers if exact classes are missing
    if (nodes.length === 0) {
      const allProse = document.querySelectorAll('.prose, .whitespace-pre-wrap')
      nodes = Array.from(allProse).filter(n => n.innerText && n.innerText.trim().length > 0)
    }

    // Strategy 3: Aggressive fallback — look for text blocks in the main conversation area
    if (nodes.length === 0) {
      const main = document.querySelector('main') || document.body
      const potentialNodes = main.querySelectorAll('div, p')
      nodes = Array.from(potentialNodes).filter(n => {
        // Find leaf-ish nodes with substantial text to avoid duplicating parent text
        return n.innerText && n.innerText.trim().length > 10 && n.children.length <= 2
      })
    }

    // Filter out parent nodes if their children are also in the matched nodes list.
    // This prevents extracting the same message twice (e.g., once from the wrapper, once from the inner div).
    nodes = nodes.filter(node => {
      return !nodes.some(otherNode => node !== otherNode && node.contains(otherNode))
    })

    nodes.forEach((node) => {
      // Clone the node and clean it before taking rawHtml to avoid UI pollution in the exported formats
      const cleanNode = node.cloneNode(true)
      
      // Remove all scripts, styles, buttons, icons, overlays, and artifact blocks
      cleanNode.querySelectorAll('script, style, button, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought').forEach(el => el.remove())

      // Filter out dynamic tool execution logs/badges that pollute the conversational HTML
      cleanNode.querySelectorAll('div, span, button, details').forEach(el => {
        // Prevent deleting parent containers or paragraphs by only removing leaf elements or specific details/buttons
        if (el.children.length > 0 && el.tagName !== 'DETAILS' && el.tagName !== 'BUTTON') {
          return
        }

        const txt = el.innerText || el.textContent || ''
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
          el.remove()
        }
      })

      const text = ChatExporter.extractCleanText(cleanNode)
      const rawHtml = cleanNode.innerHTML
      if (!text || text.length < 2) return

      // Determine role using precise DOM matching to avoid substring bugs
      let role = 'assistant'
      
      const isUser = node.matches('[data-testid="user-message"]') ||
        node.closest('[data-testid="user-message"]') !== null ||
        node.matches('.font-user-message') ||
        node.closest('.font-user-message') !== null ||
        node.getAttribute('data-is-user') === 'true' ||
        (node.closest('[data-is-user]') && node.closest('[data-is-user]').getAttribute('data-is-user') === 'true') ||
        node.outerHTML.toLowerCase().includes('human-turn')

      if (isUser) {
        role = 'user'
      }

      messages.push({ role, content: text, htmlContent: rawHtml })
    })

    // Deduplicate by checking for very similar messages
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
        <button class="markitdown-export-btn" id="markitdown-export-md">
          MD
        </button>
        <button class="markitdown-export-btn" id="markitdown-export-pdf">
          PDF
        </button>
      `
      
      // Inject at the very top of the chatbox container
      chatbox.insertBefore(group, chatbox.firstChild)

      group.querySelector('#markitdown-export-md').addEventListener('click', () => exportChat('markdown'))
      group.querySelector('#markitdown-export-pdf').addEventListener('click', () => exportChat('pdf'))
    }

    // Try injecting periodically as Claude dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
  }

  function exportChat(format, sendResponse) {
    const messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
      return
    }

    const metadata = {
      title: document.title || 'Claude Chat',
      platform: 'Claude',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
    }

    if (format === 'markdown') {
      const md = ChatExporter.exportToMarkdown(messages, metadata)
      ChatExporter.downloadContent(md, `claude-chat-${Date.now()}.md`)
      showToast('Exported as Markdown')
    } else {
      ChatExporter.exportToPDF(messages, metadata)
      showToast('PDF export opened')
    }
  }

  // ===== Message Handling (from popup / extension) =====
  function listenForMessages() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case 'INJECT_MARKDOWN':
          injectMarkdownIntoChat(message.payload)
          sendResponse({ success: true })
          break

        case 'EXPORT_CHAT':
          exportChat(message.format || 'markdown', sendResponse)
          if (scrapeMessages().length > 0) {
            sendResponse({ success: true })
          }
          break

        case 'GET_USAGE':
          sendResponse({ ...currentUsage, totalTokens: totalTokensUsed })
          break
      }
      return true
    })
  }

  function injectMarkdownIntoChat(markdown) {
    // Find Claude's contenteditable input area
    const inputSelectors = [
      '[contenteditable="true"]',
      'div[class*="ProseMirror"]',
      'textarea',
      '[role="textbox"]',
    ]

    for (const selector of inputSelectors) {
      const input = document.querySelector(selector)
      if (input) {
        if (input.tagName === 'TEXTAREA') {
          input.value = markdown
          input.dispatchEvent(new Event('input', { bubbles: true }))
        } else {
          input.focus()
          // Use clipboard API for contenteditable
          navigator.clipboard.writeText(markdown).then(() => {
            document.execCommand('paste')
          }).catch(() => {
            // Fallback: set innerHTML directly
            input.innerText = markdown
            input.dispatchEvent(new Event('input', { bubbles: true }))
          })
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
