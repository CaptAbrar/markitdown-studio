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

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] ChatGPT content script loaded')
    listenForMessages()
    injectExportButtons()
  }

  // ===== Chat Scraping =====
  function scrapeMessages() {
    const messages = []

    // ChatGPT's message selectors — try multiple patterns
    const turnSelectors = [
      '[data-message-author-role]',
      '[class*="ConversationItem"]',
      'article[data-testid*="conversation-turn"]',
      '[data-testid*="conversation-turn"]',
      '.group\\/conversation-turn',
    ]

    let turns = []
    for (const selector of turnSelectors) {
      turns = document.querySelectorAll(selector)
      if (turns.length > 0) break
    }

    if (turns.length === 0) {
      // Ultimate fallback: Look for anything resembling a message
      const fallbackSelectors = [
        '[class*="message"]',
        '[class*="turn"]',
        'article',
        '[data-testid*="conversation"]'
      ]
      
      for (const selector of fallbackSelectors) {
        const els = document.querySelectorAll(selector)
        if (els.length > 0) {
          turns = Array.from(els)
          break
        }
      }
    }

    if (turns.length === 0) {
       // Last resort: find large text blocks in the main area
       const main = document.querySelector('main') || document.body
       const potentialNodes = main.querySelectorAll('div, p')
       turns = Array.from(potentialNodes).filter(n => {
         return n.innerText && n.innerText.trim().length > 10 && n.children.length <= 2
       })
    }

    if (turns.length === 0) {
      return [] // No messages found
    }

    turns.forEach((turn) => {
      // Clone the turn and clean it before taking text and htmlContent to avoid UI pollution in exported formats
      const cleanTurn = turn.cloneNode(true)
      
      // Remove all scripts, styles, buttons, icons, overlays, and artifact blocks
      cleanTurn.querySelectorAll('script, style, button, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought').forEach(el => el.remove())

      // Filter out dynamic tool execution logs/badges that pollute the conversational HTML/text
      cleanTurn.querySelectorAll('div, span, button, details').forEach(el => {
        // Prevent deleting parent containers or paragraphs by only removing leaf elements or specific details/buttons
        if (el.children.length > 0 && el.tagName !== 'DETAILS' && el.tagName !== 'BUTTON') {
          return
        }

        const txt = el.innerText || el.textContent || ''
        if (
          (txt.includes('Ran ') && (txt.includes('command') || txt.includes('script') || txt.includes('tool'))) ||
          txt.includes('created a file') ||
          txt.includes('read a file') ||
          txt.includes('Used Python') ||
          (txt.includes('Searched ') && txt.includes('site')) ||
          txt.includes('DALL-E')
        ) {
          el.remove()
        }
      })

      const text = ChatExporter.extractCleanText(cleanTurn)
      const html = cleanTurn.innerHTML
      if (!text || text.length < 2) return

      const role = turn.querySelector('[data-message-author-role="user"]') ||
        turn.className?.includes('user') ||
        turn.getAttribute('data-message-author-role') === 'user'
        ? 'user'
        : 'assistant'

      messages.push({ role, content: text, htmlContent: html })
    })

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

    // Try injecting periodically as ChatGPT dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
  }

  function exportChat(format) {
    const messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      return
    }

    const metadata = {
      title: document.title || 'ChatGPT Conversation',
      platform: 'ChatGPT',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
    }

    if (format === 'markdown') {
      const md = ChatExporter.exportToMarkdown(messages, metadata)
      ChatExporter.downloadContent(md, `chatgpt-chat-${Date.now()}.md`)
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
          input.innerText = markdown
          input.dispatchEvent(new Event('input', { bubbles: true }))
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
