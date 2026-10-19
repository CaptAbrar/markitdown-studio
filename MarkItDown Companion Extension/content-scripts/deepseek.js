/**
 * MarkItDown Companion — DeepSeek Content Script
 * Features:
 *   - Chat export (scrapes DOM for messages)
 *   - Markdown file injection into chat input
 *   - Export buttons in the header
 *   - No token tracking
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

  function isLightMode() {
    if (document.documentElement.classList.contains('light') ||
        document.body?.classList.contains('light') ||
        document.documentElement.getAttribute('data-theme') === 'light' ||
        document.documentElement.getAttribute('data-mode') === 'light') {
      return true
    }
    try {
      const bg = window.getComputedStyle(document.body).backgroundColor
      const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
      if (match) {
        const brightness = (parseInt(match[1]) * 299 + parseInt(match[2]) * 587 + parseInt(match[3]) * 114) / 1000
        return brightness > 180
      }
    } catch (e) {}
    return false
  }

  const PLATFORM = 'deepseek'

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] DeepSeek content script loaded')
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

        let attempts = 0
        const maxAttempts = 30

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

        setTimeout(tryInject, 500)
      })
    } catch {
      // Ignore extension context invalidated
    }
  }

  function injectMarkdownIntoChatSilently(markdown, fileName) {
    const inputSelectors = [
      '#chat-input',
      'textarea[placeholder]',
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

  // ===== Chat Scraping =====
  function scrapeMessages() {
    const messages = []

    // DeepSeek's message selectors — try multiple patterns
    const turnSelectors = [
      '[class*="chat-message"]',
      '[class*="message-content"]',
      '[data-role]',
      '[class*="markdown-body"]',
      '.ds-markdown',
      '[class*="msg-"]',
      '[data-testid*="message"]',
      '[data-message-author-role]',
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
      // Fallback: Look for anything resembling a message
      const fallbackSelectors = [
        '[class*="message"]',
        '[class*="turn"]',
        '[class*="conversation"]',
        'article',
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
       // Last resort: find large text blocks in the main area
       const main = document.querySelector('main') || document.querySelector('[class*="chat"]') || document.body
       const potentialNodes = main.querySelectorAll('div, p')
       turns = Array.from(potentialNodes).filter(n => {
         return n.innerText && n.innerText.trim().length > 10 && n.children.length <= 2
       })
    }

    if (turns.length === 0) {
      return []
    }

    turns.forEach((turn) => {
      const cleanTurn = turn.cloneNode(true)

      // Clean buttons safely
      cleanTurn.querySelectorAll('button').forEach(btn => {
        const btnText = (btn.innerText || btn.textContent || '').trim().toLowerCase();
        if (
          btnText === 'copy' ||
          btnText === 'copy code' ||
          btnText === 'share' ||
          btnText === 'regenerate' ||
          btnText === 'retry' ||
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

      // Remove scripts, styles, icons, overlays, and screen-reader-only elements
      cleanTurn.querySelectorAll('script, style, svg, .markitdown-overlay, .markitdown-export-group, .sr-only, .visually-hidden, [class*="sr-only"], [class*="visually-hidden"]').forEach(el => el.remove())

      // Extract image URLs from live DOM
      const images = []

      const addScrapedSrc = (src, imgEl = null) => {
        if (!src) return
        if (
          src.startsWith('data:image/gif') ||
          src.startsWith('data:image/svg') ||
          (src.startsWith('data:image') && src.length < 100)
        ) {
          return
        }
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
          } catch (e) {}
        }
        if (src.length > 10) {
          images.push(src)
        }
      }

      turn.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('data-src') ||
                    img.getAttribute('data-original') ||
                    img.src ||
                    ''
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
          const dataUrl = canvas.toDataURL('image/png')
          if (dataUrl && dataUrl.length > 100) {
            images.push(dataUrl)
          }
        } catch (e) {}
      })

      const text = ChatExporter.extractCleanText(cleanTurn)
      const html = cleanTurn.innerHTML
      if ((!text || text.trim().length < 2) && images.length === 0) return

      // Determine role — DeepSeek uses various patterns
      const isUser =
        turn.querySelector('[data-role="user"]') ||
        turn.getAttribute('data-role') === 'user' ||
        turn.className?.includes('user') ||
        turn.querySelector('[class*="user"]') !== null

      const role = isUser ? 'user' : 'assistant'

      messages.push({ role, content: text, htmlContent: html, images })
    })

    return dedupeMessages(messages)
  }

  function dedupeMessages(messages) {
    const seen = new Set()
    let emptyCount = 0
    return messages.filter((msg) => {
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
      const inputEl = document.querySelector('textarea, [contenteditable="true"], [role="textbox"]')
      if (!inputEl) return

      const chatbox = inputEl.closest('form') ||
                      inputEl.closest('[class*="input-area"]') ||
                      inputEl.closest('[class*="chat-input"]') ||
                      inputEl.closest('[class*="input"]') ||
                      inputEl.parentElement

      if (!chatbox) return

      // Target outer prompt card so the export bar sits cleanly above it,
      // preventing it from overlaying the user typing area or DeepSeek's inner controls
      const promptCard = inputEl.closest('form') || 
                         inputEl.closest('[class*="chat-input"]') || 
                         inputEl.closest('[class*="input-container"]') || 
                         inputEl.closest('[class*="input"]') || 
                         chatbox

      const targetParent = promptCard && promptCard.parentElement && promptCard.parentElement.tagName !== 'BODY'
        ? promptCard.parentElement
        : null

      const existing = document.getElementById('markitdown-export-group')
      if (existing) {
        // If existing is already properly positioned before promptCard (or firstChild of chatbox), update theme and return
        if (targetParent && existing.parentElement === targetParent && existing.nextElementSibling === promptCard) {
          applyTheme(existing)
          return
        }
        if (!targetParent && existing.parentElement === chatbox && chatbox.firstElementChild === existing) {
          applyTheme(existing)
          return
        }
        existing.remove()
      }

      const group = document.createElement('div')
      group.id = 'markitdown-export-group'
      group.className = 'markitdown-overlay markitdown-export-group deepseek-theme'
      applyTheme(group)
      group.replaceChildren();

      const mdBtn = createSafeElement('button', {
        class: 'markitdown-export-btn deepseek-btn',
        id: 'markitdown-export-md'
      }, [createDocSvg(), ' MD']);

      const pdfBtn = createSafeElement('button', {
        class: 'markitdown-export-btn deepseek-btn',
        id: 'markitdown-export-pdf'
      }, [createDocSvg(), ' PDF']);

      const customBtn = createSafeElement('button', {
        class: 'markitdown-export-btn deepseek-btn',
        id: 'markitdown-export-custom'
      }, [createSlidersSvg(), ' CUSTOM']);

      group.appendChild(mdBtn);
      group.appendChild(pdfBtn);
      group.appendChild(customBtn);

      if (targetParent) {
        targetParent.insertBefore(group, promptCard)
      } else {
        chatbox.insertBefore(group, chatbox.firstChild)
      }

      group.querySelector('#markitdown-export-md').addEventListener('click', () => exportChat('markdown'))
      group.querySelector('#markitdown-export-pdf').addEventListener('click', () => exportChat('pdf'))
      group.querySelector('#markitdown-export-custom').addEventListener('click', () => openCustomExport())
    }

    function applyTheme(el) {
      if (!el) return
      if (isLightMode()) {
        el.classList.add('theme-light')
        el.classList.remove('theme-dark')
      } else {
        el.classList.add('theme-dark')
        el.classList.remove('theme-light')
      }
    }

    setInterval(tryInject, 1000)
    tryInject()
  }

  async function convertImagesToBase64(messages) {
    for (const msg of messages) {
      if (msg.images) {
        for (let i = 0; i < msg.images.length; i++) {
          const src = msg.images[i]
          if (src.startsWith('data:')) continue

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
          } catch (e) {}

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
              const separator = src.includes('?') ? '&' : '?';
              img.src = src + separator + '_markitdown_cors=1';
            });
            if (base64 && base64.length > 100) {
              msg.images[i] = base64;
              continue;
            }
          } catch (e) {}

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
    const buttons = document.querySelectorAll('.markitdown-export-btn, #markitdown-export-md, #markitdown-export-pdf, #markitdown-export-custom')
    buttons.forEach(btn => {
      if (isLoading) {
        btn.classList.add('loading')
      } else {
        btn.classList.remove('loading')
      }
    })
  }

  async function exportChat(format, options = {}, sendResponse) {
    if (typeof options === 'function') {
      sendResponse = options
      options = {}
    }

    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
      return
    }

    setExportButtonsLoading(true)
    ChatExporter.showHUD(
      format === 'markdown' ? 'Exporting Markdown...' : 'Generating Export...',
      'Scraping messages & processing media attachments...'
    )

    try {
      messages = await convertImagesToBase64(messages)

      const metadata = {
        title: document.title || 'DeepSeek Conversation',
        platform: 'DeepSeek',
        url: window.location.href,
        exportedAt: new Date().toISOString(),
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
      console.error('[MarkItDown] DeepSeek export error:', err)
      ChatExporter.hideHUD('Export failed: ' + (err.message || 'Unknown error'), false)
      if (sendResponse) sendResponse({ success: false, error: err.message })
    } finally {
      setExportButtonsLoading(false)
    }
  }

  // ===== Custom Export (Preview Tab) =====
  async function openCustomExport(sendResponse) {
    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
      return
    }

    setExportButtonsLoading(true)
    ChatExporter.showHUD('Preparing Custom Export...', 'Processing conversation & opening editor...')

    try {
      messages = await convertImagesToBase64(messages)

      const metadata = {
        title: document.title || 'DeepSeek Conversation',
        platform: 'DeepSeek',
        url: window.location.href,
        exportedAt: new Date().toISOString(),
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
      console.error('[MarkItDown] DeepSeek custom export error:', e)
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
    const inputSelectors = [
      '#chat-input',
      'textarea[placeholder]',
      '[contenteditable="true"]',
      'div[class*="ProseMirror"]',
      'textarea',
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
