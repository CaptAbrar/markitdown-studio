/**
 * MarkItDown Companion — Chat Exporter
 * Exports AI chat conversations as Markdown or PDF.
 * Inspired by AI-Chat-Exporter (https://github.com/Faisaladuko/AI-Chat-Exporter)
 */

// eslint-disable-next-line no-unused-vars
const ChatExporter = (() => {
  'use strict'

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
      const roleLabel = msg.role === 'user' ? '👤 **User**' : '🤖 **Assistant**'
      const timestamp = msg.timestamp ? ` — _${msg.timestamp}_` : ''

      lines.push(`### ${roleLabel}${timestamp}`)
      lines.push('')
      lines.push(msg.content)
      lines.push('')

      if (idx < messages.length - 1) {
        lines.push('---')
        lines.push('')
      }
    })

    return lines.join('\n')
  }

  /**
   * Export chat as PDF using canvas rendering for pixel-perfect output.
   * Uses a canvas-based approach for high-quality PDF generation.
   *
   * @param {Array<{role: string, content: string}>} messages
   * @param {Object} metadata
   */
  function exportToPDF(messages, metadata = {}) {
    // Build HTML content for PDF rendering
    const htmlContent = buildPDFHTML(messages, metadata)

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

      // Fallback timeout (3 seconds) in case loading hangs
      setTimeout(() => {
        if (loadedCount < totalImages) {
          triggerPrint()
        }
      }, 3000)
    }
  }

  /**
   * Build the HTML document used for PDF renderi  /**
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
        const roleLabel = isUser ? '👤 You Asked' : `🤖 ${platform}`
        
        let contentHTML = msg.htmlContent || formatContentForPDF(msg.content)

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
    margin: 20mm 20mm 20mm 20mm;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    font-size: 10pt;
    line-height: 1.6;
    color: #1e293b;
    background: #fff;
    padding-bottom: 30px;
  }
  .header {
    border-bottom: 2px solid #e2e8f0;
    padding-bottom: 16px;
    margin-bottom: 32px;
  }
  .header h1 {
    font-size: 18pt;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.3;
    margin-bottom: 8px;
    letter-spacing: -0.02em;
  }
  .header-meta {
    font-size: 8pt;
    color: #64748b;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .header-meta span {
    margin-right: 24px;
  }
  .message {
    margin-bottom: 24px;
    padding: 16px 20px;
    border-radius: 8px;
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
    font-size: 7.5pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid #e2e8f0;
  }
  .msg-user .msg-role { color: #2563eb; border-color: #dbeafe; }
  .msg-assistant .msg-role { color: #059669; border-color: #d1fae5; }
  
  .msg-content {
    font-size: 9.5pt;
    line-height: 1.65;
    color: #334155;
  }
  
  /* Prose elements styled inside PDF */
  .msg-content p {
    margin-bottom: 12px;
  }
  .msg-content p:last-child {
    margin-bottom: 0;
  }
  .msg-content h1, .msg-content h2, .msg-content h3, .msg-content h4 {
    color: #0f172a;
    font-weight: 700;
    margin-top: 18px;
    margin-bottom: 8px;
    page-break-after: avoid;
  }
  .msg-content h1 { font-size: 13pt; border-bottom: 1px solid #f1f5f9; padding-bottom: 4px; }
  .msg-content h2 { font-size: 12pt; }
  .msg-content h3 { font-size: 10.5pt; }
  
  .msg-content ul, .msg-content ol {
    margin-top: 6px;
    margin-bottom: 12px;
    padding-left: 20px;
  }
  .msg-content li {
    margin-bottom: 4px;
  }
  
  /* alternating table style */
  .msg-content table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
    font-size: 8.5pt;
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
    padding: 8px 12px;
    border-bottom: 2px solid #cbd5e1;
  }
  .msg-content td {
    padding: 8px 12px;
    border-bottom: 1px solid #e2e8f0;
  }
  .msg-content tr:nth-child(even) {
    background-color: #f8fafc;
  }
  
  /* premium code block styling */
  .msg-content pre {
    background-color: #1e293b !important;
    color: #f8fafc !important;
    padding: 12px 16px !important;
    border-radius: 6px !important;
    overflow-x: auto !important;
    margin: 14px 0 !important;
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace !important;
    font-size: 8pt !important;
    line-height: 1.45 !important;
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
    padding: 2px 4px !important;
    border-radius: 4px !important;
    font-size: 8.5pt !important;
  }
  .msg-content pre code {
    background-color: transparent !important;
    color: #f8fafc !important;
    padding: 0 !important;
    border-radius: 0 !important;
  }
  
  /* math equation styling */
  .katex-display {
    margin: 14px 0;
    padding: 6px 0;
    overflow-x: auto;
    overflow-y: hidden;
  }
  
  /* blockquotes */
  .msg-content blockquote {
    border-left: 4px solid #cbd5e1;
    padding-left: 14px;
    margin: 14px 0;
    color: #475569;
    font-style: italic;
  }
  
  /* images styling for print */
  .msg-content img {
    max-width: 100%;
    max-height: 280px;
    height: auto;
    display: block;
    margin: 14px 0;
    border-radius: 6px;
    border: 1px solid #e2e8f0;
    page-break-inside: avoid;
  }
  
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .msg-user { page-break-inside: avoid; }
  }
  
  /* watermarked branding footer */
  .branding {
    text-align: center;
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid #f1f5f9;
    font-size: 7.5pt;
    color: #94a3b8;
    font-weight: 500;
    letter-spacing: 0.03em;
    page-break-inside: avoid;
  }
  .branding span {
    font-weight: 700;
    color: #475569;
  }
</style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(title)}</h1>
    <div class="header-meta">
      <span>Platform: ${escapeHtml(platform)}</span>
      <span>Exported: ${escapeHtml(exportedAt)}</span>
    </div>
  </div>
  ${messagesHTML}
  
  <div class="branding">
    Generated using <span>MarkItDown</span> by NeoSparkX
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
    
    // Remove scripts, styles, buttons, overlays, selection checkboxes, and artifacts
    clone.querySelectorAll('script, style, button, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought').forEach(el => el.remove())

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
    
    // Clean up excessive newlines caused by display math replacements
    text = text.replace(/\n{3,}/g, '\n\n')
    
    return text.trim()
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
  }
})()
