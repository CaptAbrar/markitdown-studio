/**
 * MarkItDown Companion — Chat Exporter
 * Exports AI chat conversations as Markdown or PDF.
 * Inspired by AI-Chat-Exporter (https://github.com/Faisaladuko/AI-Chat-Exporter)
 */

// eslint-disable-next-line no-unused-vars
const ChatExporter = (() => {
  'use strict'

  /**
   * Get the official logo URL for a platform.
   *
   * @param {string} platform
   * @returns {string} Full icon URL
   */
  function getPlatformIcon(platform) {
    const p = (platform || '').toLowerCase()
    let iconPath = ''
    if (p.includes('chatgpt') || p.includes('openai')) {
      iconPath = 'icons/ChatGPT-Logo.png'
    } else if (p.includes('claude') || p.includes('anthropic')) {
      iconPath = 'icons/claude-ai-icon.svg'
    } else if (p.includes('gemini') || p.includes('google')) {
      iconPath = 'icons/gemini.svg'
    } else if (p.includes('deepseek')) {
      iconPath = 'icons/deepseek.svg'
    } else if (p.includes('grok')) {
      iconPath = 'icons/grok-light.svg'
    } else {
      iconPath = 'icons/icon48.png'
    }

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(iconPath)
    }
    return '../' + iconPath
  }

  /**
   * Convert scraped messages to clean Markdown format.
   *
   * @param {Array<{role: string, content: string, timestamp?: string}>} messages
   * @param {Object} metadata - { title, platform, url, exportedAt }
   * @returns {string} Markdown content
   */
  function exportToMarkdown(messages, metadata = {}) {
    const lines = []

    // Header with branding
    lines.push(`_Exported using **MarkItDown** by **NeoSparkX**_`)
    lines.push('')
    lines.push(`# ${metadata.title || 'AI Chat Export'}`)
    lines.push('')
    lines.push('---')
    lines.push('')
    lines.push(`| Field | Value |`)
    lines.push(`| --- | --- |`)
    lines.push(`| **Platform** | ${metadata.platform || 'Unknown'} |`)
    lines.push(`| **URL** | ${metadata.url || 'N/A'} |`)
    lines.push(`| **Exported** | ${metadata.exportedAt || new Date().toISOString()} |`)
    lines.push(`| **Messages** | ${messages.length} |`)
    lines.push('')
    lines.push('---')
    lines.push('')

    // Messages
    messages.forEach((msg, idx) => {
      const platformName = metadata.platform || 'Assistant'
      const roleLabel = msg.role === 'user' ? '👤 **User**' : `✦ **${platformName}**`
      const timestamp = msg.timestamp ? ` — _${msg.timestamp}_` : ''

      lines.push(`### ${roleLabel}${timestamp}`)
      lines.push('')
      lines.push(msg.content)
      lines.push('')

      // Include images in markdown export
      if (msg.images && Array.isArray(msg.images) && msg.images.length > 0) {
        msg.images.forEach((src, imgIdx) => {
          // Only include URL-based images in markdown (base64 data URIs are too large)
          if (src && !src.startsWith('data:')) {
            lines.push(`![Image ${imgIdx + 1}](${src})`)
            lines.push('')
          } else if (src && src.startsWith('data:')) {
            lines.push(`![Image ${imgIdx + 1}](${src})`)
            lines.push('')
          }
        })
      }

      if (idx < messages.length - 1) {
        lines.push('---')
        lines.push('')
      }
    })

    return lines.join('\n')
  }

  /**
   * Export chat as PDF using canvas rendering for pixel-perfect output.
   * All images are converted to base64 data URIs before rendering to ensure
   * they appear in the printed PDF regardless of CORS restrictions.
   *
   * @param {Array<{role: string, content: string}>} messages
   * @param {Object} metadata
   */
  async function exportToPDF(messages, metadata = {}) {
    // Build HTML content for PDF rendering
    let htmlContent = buildPDFHTML(messages, metadata)

    // Convert all external image URLs in the HTML to base64 data URIs
    // This is the most reliable approach: process the ACTUAL img tags
    // that will appear in the PDF, not a separately-scraped images array
    htmlContent = await embedAllImagesAsBase64(htmlContent)

    // Create an off-screen iframe for rendering
    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:794px;height:1123px;'
    document.body.appendChild(iframe)

    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document
    iframeDoc.open()
    iframeDoc.write(htmlContent)
    iframeDoc.close()

    // Helper function to trigger printing and cleanup
    const triggerPrint = () => {
      iframe.contentWindow.print()
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe)
        }
      }, 1000)
    }

    // Wait for all images inside the iframe to load before calling the print dialog
    const images = iframeDoc.querySelectorAll('img')
    if (images.length === 0) {
      setTimeout(triggerPrint, 500)
    } else {
      let loadedCount = 0
      const totalImages = images.length
      
      const checkImageLoad = () => {
        loadedCount++
        if (loadedCount === totalImages) {
          setTimeout(triggerPrint, 500) // Small buffer for rendering layout
        }
      }

      images.forEach((img) => {
        if (img.complete) {
          checkImageLoad()
        } else {
          img.addEventListener('load', checkImageLoad)
          img.addEventListener('error', checkImageLoad) // Don't block print if an image fails to load
        }
      })

      // Fallback timeout (5 seconds) to account for large base64 images
      setTimeout(() => {
        if (loadedCount < totalImages) {
          triggerPrint()
        }
      }, 5000)
    }
  }

  /**
   * Parse HTML string, find all <img> tags with external URLs, and convert
   * each to a base64 data URI using the background service worker.
   * This ensures images are self-contained in the PDF regardless of CORS.
   */
  async function embedAllImagesAsBase64(html) {
    const container = document.createElement('div')
    container.innerHTML = html

    const imgs = container.querySelectorAll('img')
    if (imgs.length === 0) return html

    // Process all images in parallel for speed
    const promises = Array.from(imgs).map(async (img) => {
      const src = img.getAttribute('src') || ''

      // Skip images already embedded as base64 or with no/tiny src
      if (!src || src.startsWith('data:') || src.length < 10) return

      // Skip SVG/GIF placeholders
      if (src.startsWith('data:image/svg') || src.startsWith('data:image/gif')) return

      // Method 1: Try to draw the already-loaded page image onto a canvas
      // (works if the image was loaded same-origin or with CORS)
      try {
        // Find the corresponding image in the live page DOM
        const pageImgs = document.querySelectorAll('img')
        for (const pageImg of pageImgs) {
          if ((pageImg.src === src || pageImg.getAttribute('data-src') === src) &&
              pageImg.complete && pageImg.naturalWidth > 0) {
            const canvas = document.createElement('canvas')
            canvas.width = pageImg.naturalWidth
            canvas.height = pageImg.naturalHeight
            const ctx = canvas.getContext('2d')
            ctx.drawImage(pageImg, 0, 0)
            const base64 = canvas.toDataURL('image/png')
            if (base64 && base64.length > 100) {
              img.setAttribute('src', base64)
              img.removeAttribute('srcset')
              return
            }
          }
        }
      } catch (e) {
        // Canvas tainted by CORS, continue to next method
      }

      // Method 2: Fetch via background service worker (bypasses CORS)
      try {
        const base64 = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage(
            { type: 'FETCH_IMAGE_AS_BASE64', url: src },
            (response) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message))
              } else if (response && response.success) {
                resolve(response.base64)
              } else {
                reject(new Error(response?.error || 'Unknown error'))
              }
            }
          )
        })
        if (base64 && base64.length > 100) {
          img.setAttribute('src', base64)
          img.removeAttribute('srcset')
          return
        }
      } catch (e) {
        // Service worker fetch failed
      }

      // Method 3: Direct fetch from content script context
      try {
        const res = await fetch(src)
        if (res.ok) {
          const blob = await res.blob()
          const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result)
            reader.onerror = reject
            reader.readAsDataURL(blob)
          })
          if (base64 && base64.length > 100) {
            img.setAttribute('src', base64)
            img.removeAttribute('srcset')
          }
        }
      } catch (e) {
        console.warn('MarkItDown: Could not convert image for PDF:', src)
      }
    })

    await Promise.all(promises)
    return container.innerHTML
  }

  /**
   * Build the HTML document used for PDF rendering.
   */
  function buildPDFHTML(messages, metadata) {
    const title = metadata.title || 'AI Chat Export'
    const platform = metadata.platform || 'Unknown'
    const exportedAt = metadata.exportedAt || new Date().toLocaleString()

    const messagesHTML = messages
      .map((msg) => {
        const isUser = msg.role === 'user'
        const roleClass = isUser ? 'msg-user' : 'msg-assistant'
        
        let roleLabel = ''
        if (isUser) {
          roleLabel = '👤 You Asked'
        } else {
          const iconUrl = getPlatformIcon(platform)
          roleLabel = `<img src="${iconUrl}" class="platform-icon" alt="${escapeHtml(platform)}" />${escapeHtml(platform)}`
        }
        
        let contentHTML = msg.htmlContent || formatContentForPDF(msg.content)

        // Inject scraped images into the HTML content
        const images = msg.images && Array.isArray(msg.images) ? msg.images : []
        if (images.length > 0) {
          contentHTML = injectImagesToHTML(contentHTML, images)
        }

        return `
          <div class="message ${roleClass}">
            <div class="msg-role">${roleLabel}</div>
            <div class="msg-content">${contentHTML}</div>
          </div>
        `
      })
      .join('')

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @page {
    size: A4;
    margin: 15mm 15mm 20mm 15mm;
    @bottom-left {
      content: "Made with MarkItDown from NeoSparkX";
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 7.5pt;
      font-weight: 500;
      color: #94a3b8;
    }
    @bottom-right {
      content: "Page " counter(page);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 7.5pt;
      font-weight: 500;
      color: #94a3b8;
    }
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 9.5pt;
    line-height: 1.45;
    color: #1e293b;
    background: #fff;
    margin: 0;
    padding: 0;
  }
  .print-wrapper {
    width: 100%;
    padding: 0;
  }
  .header-spacer {
    display: none;
  }
  .footer-spacer {
    display: none;
  }
  .header {
    border-bottom: 2px solid #e2e8f0;
    padding-bottom: 8px;
    margin-bottom: 16px;
  }
  .header h1 {
    font-size: 15pt;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.3;
    margin-bottom: 4px;
    letter-spacing: -0.02em;
  }
  .header-meta {
    font-size: 7.5pt;
    color: #64748b;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .header-meta span {
    margin-right: 20px;
  }
  .message {
    margin-bottom: 12px;
    padding: 10px 14px;
    border-radius: 6px;
  }
  .msg-user {
    background-color: #f8fafc;
    border-left: 4px solid #3b82f6;
    page-break-inside: avoid;
  }
  .msg-assistant {
    background-color: #ffffff;
    border: 1px solid #f1f5f9;
    border-left: 4px solid #10b981;
    page-break-inside: auto;
  }
  .msg-role {
    font-size: 7pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 8px;
    padding-bottom: 4px;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
  }
  .platform-icon {
    width: 12px;
    height: 12px;
    margin-right: 5px;
    display: inline-block;
    vertical-align: middle;
    object-fit: contain;
  }
  .msg-user .msg-role { color: #2563eb; border-color: #dbeafe; }
  .msg-assistant .msg-role { color: #059669; border-color: #d1fae5; }
  
  .msg-content {
    font-size: 9pt;
    line-height: 1.5;
    color: #334155;
  }
  
  /* Prose elements styled inside PDF */
  .msg-content p {
    margin-bottom: 8px;
  }
  .msg-content p:last-child {
    margin-bottom: 0;
  }
  .msg-content h1, .msg-content h2, .msg-content h3, .msg-content h4 {
    color: #0f172a;
    font-weight: 700;
    margin-top: 12px;
    margin-bottom: 6px;
    page-break-after: avoid;
  }
  .msg-content h1 { font-size: 11pt; border-bottom: 1px solid #f1f5f9; padding-bottom: 3px; }
  .msg-content h2 { font-size: 10.5pt; }
  .msg-content h3 { font-size: 9.5pt; }
  
  .msg-content ul, .msg-content ol {
    margin-top: 4px;
    margin-bottom: 8px;
    padding-left: 16px;
  }
  .msg-content li {
    margin-bottom: 3px;
  }
  
  /* alternating table style */
  .msg-content table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
    font-size: 8pt;
    page-break-inside: auto;
  }
  .msg-content tr {
    page-break-inside: avoid;
    page-break-after: auto;
  }
  .msg-content th {
    background-color: #f1f5f9;
    color: #1e293b;
    font-weight: 600;
    text-align: left;
    padding: 6px 10px;
    border-bottom: 2px solid #cbd5e1;
  }
  .msg-content td {
    padding: 6px 10px;
    border-bottom: 1px solid #e2e8f0;
  }
  .msg-content tr:nth-child(even) {
    background-color: #f8fafc;
  }
  
  /* premium code block styling */
  .msg-content pre {
    background-color: #1e293b !important;
    color: #f8fafc !important;
    padding: 8px 12px !important;
    border-radius: 5px !important;
    overflow-x: auto !important;
    margin: 10px 0 !important;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace !important;
    font-size: 7.5pt !important;
    line-height: 1.35 !important;
    border: none !important;
  }
  .msg-content pre *,
  .msg-content pre code,
  .msg-content pre code * {
    background-color: transparent !important;
    color: #f8fafc !important;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace !important;
  }
  .msg-content code {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace !important;
    background-color: #f1f5f9 !important;
    color: #0f172a !important;
    padding: 1px 3px !important;
    border-radius: 3px !important;
    font-size: 8pt !important;
  }
  .msg-content pre code {
    background-color: transparent !important;
    color: #f8fafc !important;
    padding: 0 !important;
    border-radius: 0 !important;
  }
  
  /* math equation styling */
  .katex-display {
    margin: 10px 0;
    padding: 4px 0;
    overflow-x: auto;
    overflow-y: hidden;
  }
  
  /* blockquotes */
  .msg-content blockquote {
    border-left: 3px solid #cbd5e1;
    padding-left: 10px;
    margin: 10px 0;
    color: #475569;
    font-style: italic;
  }
  
  /* images styling for print */
  .msg-content img {
    max-width: 100%;
    max-height: 180px;
    height: auto;
    display: block;
    margin: 8px 0;
    border-radius: 5px;
    border: 1px solid #e2e8f0;
    page-break-inside: avoid;
  }
  
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .msg-user { page-break-inside: avoid; }
  }
  

  
  .sr-only,
  .visually-hidden,
  [class*="sr-only"],
  [class*="visually-hidden"] {
    display: none !important;
  }
</style>
</head>
<body>
  <div class="print-wrapper">
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr>
          <td><div class="header-spacer"></div></td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <div class="header">
              <h1>${escapeHtml(title)}</h1>
              <div class="header-meta">
                <span>Platform: ${escapeHtml(platform)}</span>
                <span>Exported: ${escapeHtml(exportedAt)}</span>
              </div>
            </div>
            ${messagesHTML}
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td><div class="footer-spacer"></div></td>
        </tr>
      </tfoot>
    </table>
  </div>
</body>
</html>`
  }

  /**
   * Format message content for PDF HTML, handling code blocks and basic markdown.
   */
  function formatContentForPDF(content) {
    if (!content) return ''

    let html = escapeHtml(content)

    // Convert code blocks: ```language\ncode\n```
    html = html.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang, code) => `<pre><code class="lang-${lang}">${code}</code></pre>`
    )

    // Convert inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>')

    // Convert bold: **text**
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

    // Convert italic: *text*
    html = html.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')

    // Convert line breaks
    html = html.replace(/\n/g, '<br>')

    return html
  }

  /**
   * Trigger file download via Background Worker (Avoids UUID/gibberish filenames)
   */
  function downloadContent(content, filename, mimeType = 'text/markdown') {
    // Sanitize filename to prevent download blocking
    const safeFilename = filename.replace(/[/\\?%*:|"<>]/g, '-').trim() || 'MarkItDown_Chat_Export.md'
    
    chrome.runtime.sendMessage({
      type: 'DOWNLOAD_FILE',
      content: content,
      filename: safeFilename,
      mimeType: mimeType
    })
  }

  /**
   * Extract text content from an element, replacing MathJax/KaTeX math formulas with LaTeX notations ($ or $$)
   */
  function extractCleanText(node) {
    if (!node) return ''
    
    // Clone node to avoid modifying the live webpage UI
    const clone = node.cloneNode(true)
    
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

    // Remove scripts, styles, overlays, selection checkboxes, artifacts, and screen-reader-only text elements
    clone.querySelectorAll('script, style, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought, .sr-only, .visually-hidden, [class*="sr-only"], [class*="visually-hidden"]').forEach(el => el.remove())

    // Filter out dynamic tool logs/badges that pollute the conversational text
    clone.querySelectorAll('div, span, button, details').forEach(el => {
      // Prevent deleting parent containers or paragraphs by only removing leaf elements or specific details/buttons
      if (el.children.length > 0 && el.tagName !== 'DETAILS' && el.tagName !== 'BUTTON') {
        return
      }

      const text = el.innerText || el.textContent || ''
      if (
        (text.includes('Ran ') && (text.includes('command') || text.includes('script') || text.includes('tool'))) ||
        text.includes('created a file') ||
        text.includes('read a file') ||
        text.includes('Document · PDF') ||
        text.includes('Download') ||
        text.includes('Used Google Search') ||
        text.includes('Searched Google') ||
        text.includes('Used tool') ||
        text.includes('Used Python') ||
        (text.includes('Searched ') && text.includes('site')) ||
        text.includes('DALL-E') ||
        text.includes('Architected professional') ||
        text.includes('Orchestrated comprehensive')
      ) {
        el.remove()
      }
    })

    // Handle KaTeX elements (often used in Claude, ChatGPT)
    clone.querySelectorAll('.katex').forEach(katexEl => {
      // 1. Look for LaTeX annotation
      const annotation = katexEl.querySelector('annotation[encoding="application/x-tex"], annotation')
      if (annotation) {
        const latex = annotation.textContent.trim()
        const isDisplay = !!katexEl.closest('.katex-display')
        const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `
        
        const displayParent = katexEl.closest('.katex-display')
        if (displayParent) {
          displayParent.replaceWith(document.createTextNode(replacement))
        } else {
          katexEl.replaceWith(document.createTextNode(replacement))
        }
      } else {
        // 2. Fallback to attributes
        const latex = katexEl.getAttribute('data-latex') || katexEl.getAttribute('data-math')
        if (latex) {
          const isDisplay = !!katexEl.closest('.katex-display') || katexEl.classList.contains('katex-display')
          const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `
          katexEl.replaceWith(document.createTextNode(replacement))
        }
      }
    })

    // Handle MathJax elements (often used in Gemini)
    clone.querySelectorAll('mjx-container, .MathJax, [class*="MathJax"]').forEach(mathjaxEl => {
      // Try annotation first
      const annotation = mathjaxEl.querySelector('annotation')
      if (annotation) {
        const latex = annotation.textContent.trim()
        const isDisplay = mathjaxEl.getAttribute('display') === 'block' || mathjaxEl.classList.contains('mjx-bdisplay') || !!mathjaxEl.closest('[display="block"]')
        const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `
        mathjaxEl.replaceWith(document.createTextNode(replacement))
      } else {
        // Try attributes
        const latex = mathjaxEl.getAttribute('data-math') || mathjaxEl.getAttribute('data-latex') || mathjaxEl.getAttribute('data-value')
        if (latex) {
          const isDisplay = mathjaxEl.getAttribute('display') === 'block' || mathjaxEl.classList.contains('mjx-bdisplay')
          const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `
          mathjaxEl.replaceWith(document.createTextNode(replacement))
        }
      }
    })

    // In some MathJax versions, raw LaTeX is in hidden scripts
    clone.querySelectorAll('script[type^="math/tex"]').forEach(scriptEl => {
      const latex = scriptEl.textContent.trim()
      const isDisplay = scriptEl.getAttribute('type').includes('mode=display')
      const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `
      scriptEl.replaceWith(document.createTextNode(replacement))
    })

    // Get the clean text
    let text = clone.innerText || clone.textContent || ''
    
    // Clean up screen reader accessibility prefixes (e.g. "You said:", "ChatGPT said:")
    text = text.replace(/^(You|ChatGPT|Claude|Gemini|DeepSeek|Grok|Assistant) said:[\s\r\n]*/i, '')
    
    // Clean up excessive newlines caused by display math replacements
    text = text.replace(/\n{3,}/g, '\n\n')
    
    return text.trim()
  }

  /**
   * Inject scraped images into HTML content for PDF rendering.
   * Replaces broken img srcs (blob:, cross-origin, expired) with the
   * correctly-scraped versions from msg.images (typically base64 data URIs).
   * Appends any extra images not already present as img tags.
   */
  function injectImagesToHTML(html, images) {
    if (!images || images.length === 0) return html

    const container = document.createElement('div')
    container.innerHTML = html

    const existingImgs = container.querySelectorAll('img')
    const usedIndices = new Set()

    // Match existing <img> elements with scraped image sources
    existingImgs.forEach((img) => {
      const origSrc = img.getAttribute('src') || ''

      // Skip tiny icons / SVG placeholders already handled
      if (
        origSrc.startsWith('data:image/svg') ||
        origSrc.startsWith('data:image/gif') ||
        (origSrc.startsWith('data:image') && origSrc.length < 100)
      ) {
        return
      }

      let matchIdx = -1

      // 1. Try exact URL match
      for (let i = 0; i < images.length; i++) {
        if (!usedIndices.has(i) && images[i] === origSrc) {
          matchIdx = i
          break
        }
      }

      // 2. If no exact match (blob converted to base64, or URL changed),
      //    use the next available scraped image positionally
      if (matchIdx === -1) {
        for (let i = 0; i < images.length; i++) {
          if (!usedIndices.has(i)) {
            matchIdx = i
            break
          }
        }
      }

      if (matchIdx !== -1) {
        img.setAttribute('src', images[matchIdx])
        // Remove srcset to prevent browser from overriding with broken sources
        img.removeAttribute('srcset')
        usedIndices.add(matchIdx)
      }
    })

    // Append any remaining images not matched to existing <img> tags
    // (e.g. images from canvas captures, background-images, etc.)
    for (let i = 0; i < images.length; i++) {
      if (!usedIndices.has(i)) {
        const newImg = document.createElement('img')
        newImg.setAttribute('src', images[i])
        newImg.setAttribute('alt', 'Chat image')
        container.appendChild(newImg)
      }
    }

    return container.innerHTML
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return ''
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
  }

  return {
    exportToMarkdown,
    exportToPDF,
    downloadContent,
    extractCleanText,
    getPlatformIcon,
  }
})()
