/**
 * MarkItDown Companion — Advanced Exporter Suite
 * Multi-Format Exporter:
 *   1. Markdown (.md): URL, embedded Base64, and JSZip archive (images/ dir + .zip)
 *   2. Microsoft Word (.docx): Client-side compilation with styled code blocks, headings, TOC, tables
 *   3. Retina PNG Snapshot: Offscreen DOM rendering at 2x Retina minimum via html2canvas
 *   4. Vector PDF: Offline preview with KaTeX math rendering, syntax highlighting, and @media print
 */

/* global chrome, JSZip, docx, html2canvas, marked */

// eslint-disable-next-line no-unused-vars
const ChatExporter = (() => {
  'use strict';

  /**
   * Official logo URLs for AI platforms
   */
  function getPlatformIcon(platform) {
    const p = (platform || '').toLowerCase();
    let iconPath;
    if (p.includes('chatgpt') || p.includes('openai')) {
      iconPath = 'icons/ChatGPT-Logo.png';
    } else if (p.includes('claude') || p.includes('anthropic')) {
      iconPath = 'icons/claude-ai-icon.svg';
    } else if (p.includes('gemini') || p.includes('google')) {
      iconPath = 'icons/gemini.svg';
    } else if (p.includes('deepseek')) {
      iconPath = 'icons/deepseek.svg';
    } else if (p.includes('grok')) {
      iconPath = 'icons/grok-light.svg';
    } else {
      iconPath = 'icons/icon48.png';
    }

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(iconPath);
    }
    return '../' + iconPath;
  }

  /**
   * Consolidate consecutive turns of the same role (e.g. multi-step assistant actions + replies)
   * into unified turns while preserving ordered structured `contents` blocks.
   */
  function consolidateTurns(messages) {
    if (!Array.isArray(messages) || messages.length === 0) return [];
    const consolidated = [];

    for (const msg of messages) {
      if (!msg) continue;
      const role = msg.role || 'assistant';
      const content = (typeof msg.content === 'string' ? msg.content : '').trim();
      const htmlContent = (typeof msg.htmlContent === 'string' ? msg.htmlContent : '').trim();
      const images = Array.isArray(msg.images) ? [...msg.images] : [];
      const contents = Array.isArray(msg.contents) ? [...msg.contents] : null;
      const timestamp = msg.timestamp || '';
      const metadata = msg.metadata || {};

      const prev = consolidated.length > 0 ? consolidated[consolidated.length - 1] : null;

      if (prev && prev.role === role) {
        if (content) {
          prev.content = prev.content ? `${prev.content}\n\n${content}` : content;
        }
        if (htmlContent) {
          prev.htmlContent = prev.htmlContent ? `${prev.htmlContent}<br><br>${htmlContent}` : htmlContent;
        }
        if (contents && contents.length > 0) {
          if (Array.isArray(prev.contents)) {
            prev.contents.push(...contents);
          } else {
            const prefix = prev.content ? [{ type: 'text', content: prev.content }] : [];
            prev.contents = [...prefix, ...contents];
          }
        } else if (Array.isArray(prev.contents) && content) {
          prev.contents.push({ type: 'text', content });
        }
        if (images.length > 0) {
          const existingImages = new Set(prev.images || []);
          for (const img of images) {
            if (img && !existingImages.has(img)) {
              prev.images.push(img);
              existingImages.add(img);
            }
          }
        }
        if (timestamp) {
          prev.timestamp = timestamp;
        }
        if (metadata && Object.keys(metadata).length > 0) {
          prev.metadata = { ...(prev.metadata || {}), ...metadata };
        }
      } else {
        const entry = {
          ...msg,
          role,
          content,
          htmlContent,
          images,
          timestamp,
          metadata
        };
        if (contents) {
          entry.contents = contents;
        }
        consolidated.push(entry);
      }
    }

    return consolidated;
  }

  // =========================================================================
  // MATH-SAFE MARKDOWN RENDERER (Protects LaTeX from marked.parse mangling)
  // =========================================================================

  /**
   * Normalize ChatGPT / LLM LaTeX delimiters outside code fences & inline code:
   *  - \[...\] and \\[...\\] -> $$...$$
   *  - \(...\) and \\(...\\) -> $...$
   */
  function normalizeMathSyntax(mdText) {
    if (typeof mdText !== 'string' || !mdText) return '';
    const codeTokens = [];
    const prefix = '\u0000EXPCODE';
    const suffix = '\u0000';

    let masked = mdText.replace(/(^|\n)( {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n {0,3}\3[ \t]*(?=\n|$))/g, (m, lead, block) => {
      const idx = codeTokens.push(block) - 1;
      return `${lead}${prefix}${idx}${suffix}`;
    });

    masked = masked.replace(/(`+)([^\n`]|`(?!\1))+?\1/g, (m) => {
      const idx = codeTokens.push(m) - 1;
      return `${prefix}${idx}${suffix}`;
    });

    masked = masked
      .replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, (_m, inner) => {
        const trimmed = inner.trim();
        if (!trimmed) return '';
        return trimmed.includes('\n') ? `\n$$\n${trimmed}\n$$\n` : `$$${trimmed}$$`;
      })
      .replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, (_m, inner) => {
        const trimmed = inner.trim();
        return trimmed ? `$${trimmed}$` : '';
      })
      .replace(/\\\$\$([\s\S]*?)\\\$\$/g, (_m, inner) => `$$${inner}$$`)
      .replace(/\\\$([^\n$]+?)\\\$/g, (_m, inner) => `$${inner}$`);

    if (codeTokens.length > 0) {
      // eslint-disable-next-line no-control-regex
      masked = masked.replace(/\u0000EXPCODE(\d+)\u0000/g, (_m, idx) => codeTokens[Number(idx)] || '');
    }
    return masked;
  }

  /**
   * Render Markdown to clean HTML while strictly protecting LaTeX formulas from marked.parse()
   * (prevents <br> insertion inside multi-line display equations, underscore italicization,
   * and backslash stripping in matrices/aligned blocks).
   */
  function renderMarkdownWithMath(mdText) {
    if (typeof mdText !== 'string' || !mdText.trim()) return '';

    const normalized = normalizeMathSyntax(mdText);

    // 1. Protect fenced code blocks & inline code so `$` inside code is untouched
    const codeTokens = [];
    const codePrefix = 'MIDCODEBLOCKTOKEN';
    let working = normalized.replace(/(^|\n)( {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n {0,3}\3[ \t]*(?=\n|$))/g, (m, lead, block) => {
      const idx = codeTokens.push(block) - 1;
      return `${lead}${codePrefix}${idx}ENDTOKEN`;
    });

    working = working.replace(/(`+)([^\n`]|`(?!\1))+?\1/g, (m) => {
      const idx = codeTokens.push(m) - 1;
      return `${codePrefix}${idx}ENDTOKEN`;
    });

    // 2. Extract Display Math ($$...$$) and Inline Math ($...$) BEFORE marked.parse()
    const mathTokens = [];
    const mathPrefix = 'MIDMATHBLOCKTOKEN';

    // Display math: $$...$$ (supports multi-line \begin{aligned}...\end{aligned})
    working = working.replace(/(^|[^\\])\$\$([\s\S]+?)\$\$/g, (m, lead, expr) => {
      const trimmed = expr.trim();
      if (!trimmed) return m;
      const idx = mathTokens.push({ expr: trimmed, display: true }) - 1;
      return `${lead}\n\n${mathPrefix}${idx}ENDTOKEN\n\n`;
    });

    // Inline math: $...$ (avoid currency like "$5 and $10" or "$ 50")
    working = working.replace(/(^|[^\\$])\$([^\s$](?:[^$\n]*?[^\s$])?)\$(?!\d)/g, (m, lead, expr) => {
      // Skip plain currency numbers like $100 or $1,200.50
      if (/^\d[\d,.]*(?:\s*(?:USD|EUR|GBP|BDT|k|M|B|%))?$/i.test(expr.trim())) {
        return m;
      }
      const idx = mathTokens.push({ expr: expr.trim(), display: false }) - 1;
      return `${lead}${mathPrefix}${idx}ENDTOKEN`;
    });

    // 3. Restore code blocks so marked parses them cleanly as <pre><code> / <code>
    if (codeTokens.length > 0) {
      working = working.replace(/MIDCODEBLOCKTOKEN(\d+)ENDTOKEN/g, (_m, idx) => codeTokens[Number(idx)] || '');
    }

    // 4. Parse Markdown via marked (GFM tables, task lists, strikethrough, soft breaks)
    let html;
    if (typeof marked !== 'undefined' && typeof marked.parse === 'function') {
      try {
        html = marked.parse(working, { gfm: true, breaks: true });
      } catch {
        html = `<p>${escapeHtml(working).replace(/\n/g, '<br>')}</p>`;
      }
    } else {
      html = `<p>${escapeHtml(working).replace(/\n/g, '<br>')}</p>`;
    }

    // 5. Restore & render extracted math formulas directly via KaTeX (if available)
    const katexLib = (typeof window !== 'undefined' && window.katex) ? window.katex : null;
    if (mathTokens.length > 0) {
      // Unwrap <p>MIDMATHBLOCKTOKEN#ENDTOKEN</p> for display math so div.katex-display isn't nested inside <p>
      html = html.replace(/<p>\s*(MIDMATHBLOCKTOKEN(\d+)ENDTOKEN)\s*<\/p>/g, (full, token, idxStr) => {
        const entry = mathTokens[Number(idxStr)];
        return entry && entry.display ? token : full;
      });

      html = html.replace(/MIDMATHBLOCKTOKEN(\d+)ENDTOKEN/g, (_m, idxStr) => {
        const entry = mathTokens[Number(idxStr)];
        if (!entry) return '';
        if (katexLib && typeof katexLib.renderToString === 'function') {
          try {
            return katexLib.renderToString(entry.expr, {
              displayMode: entry.display,
              throwOnError: false,
              strict: false,
              trust: false
            });
          } catch {
            // Fall through to raw delimiters
          }
        }
        return entry.display
          ? `<div class="math-fallback">$$${escapeHtml(entry.expr)}$$</div>`
          : `<span class="math-fallback">$${escapeHtml(entry.expr)}$</span>`;
      });
    }

    // 6. Post-process DOM safely: wrap tables, add code block headers, harden links, strip scripts
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const tpl = document.createElement('template');
      if (tpl && tpl.content && typeof tpl.content.querySelectorAll === 'function') {
        tpl.innerHTML = html;
        const frag = tpl.content;

        // Strip any dangerous tags/handlers
        frag.querySelectorAll('script, iframe, object, embed').forEach((el) => el.remove());
        frag.querySelectorAll('*').forEach((el) => {
          for (const attr of Array.from(el.attributes || [])) {
            if (attr.name.toLowerCase().startsWith('on')) {
              el.removeAttribute(attr.name);
            }
          }
        });

        // Open links safely in new tab
        frag.querySelectorAll('a[href]').forEach((a) => {
          const href = a.getAttribute('href') || '';
          if (/^javascript:/i.test(href.trim())) {
            a.removeAttribute('href');
          } else {
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
          }
        });

        // Wrap tables in .table-wrapper so wide tables scroll on screen and fit cleanly in PDF
        frag.querySelectorAll('table').forEach((table) => {
          if (table.parentElement?.classList?.contains('table-wrapper')) return;
          const wrapper = document.createElement('div');
          wrapper.className = 'table-wrapper';
          table.parentNode.insertBefore(wrapper, table);
          wrapper.appendChild(table);
        });

        // Enhance fenced code blocks with a clean language label header
        frag.querySelectorAll('pre').forEach((pre) => {
          if (pre.parentElement?.classList?.contains('code-block-wrapper')) return;
          const codeEl = pre.querySelector('code');
          const langMatch = codeEl ? String(codeEl.className || '').match(/language-([a-zA-Z0-9_+#.-]+)/) : null;
          const lang = langMatch ? langMatch[1] : '';
          const wrapper = document.createElement('div');
          wrapper.className = 'code-block-wrapper';
          if (lang) {
            const header = document.createElement('div');
            header.className = 'code-block-header';
            header.textContent = lang.toUpperCase();
            wrapper.appendChild(header);
          }
          pre.parentNode.insertBefore(wrapper, pre);
          wrapper.appendChild(pre);
        });

        const container = document.createElement('div');
        container.appendChild(frag);
        return container.innerHTML;
      }
    }

    return html;
  }

  // =========================================================================
  // 1. MARKDOWN EXPORT (with 3 Image Modes: url, base64, zip)
  // =========================================================================

  /**
   * Export conversation as Markdown string or ZIP bundle
   *
   * @param {Array} messages
   * @param {Object} metadata
   * @param {Object} options { imageMode: 'url' | 'base64' | 'zip' }
   */
  async function exportToMarkdown(messages, metadata = {}, options = {}) {
    messages = consolidateTurns(messages);
    const imageMode = options.imageMode || 'url';
    const lines = [];

    // Header with branding
    lines.push('_Exported using **MarkItDown** by **NeoSparkX**_');
    lines.push('');
    lines.push(`# ${metadata.title || 'AI Chat Export'}`);
    lines.push('');
    lines.push('---');
    lines.push('');
    lines.push('| Field | Value |');
    lines.push('| --- | --- |');
    lines.push(`| **Platform** | ${metadata.platform || 'Unknown'} |`);
    lines.push(`| **URL** | ${metadata.url || 'N/A'} |`);
    lines.push(`| **Exported** | ${metadata.exportedAt || new Date().toISOString()} |`);
    lines.push(`| **Messages** | ${messages.length} |`);
    lines.push('');
    lines.push('---');
    lines.push('');

    // Handle ZIP Image Mode
    if (imageMode === 'zip') {
      if (typeof JSZip === 'undefined') {
        throw new Error('JSZip library is not loaded');
      }

      showHUD('Packaging ZIP Archive...', 'Downloading images and assembling ZIP bundle...');
      const zip = new JSZip();
      const imgFolder = zip.folder('images');
      let imageCounter = 0;
      const urlToZipPath = new Map();

      // Collect all images across messages
      for (let mIdx = 0; mIdx < messages.length; mIdx++) {
        const msg = messages[mIdx];
        const imgs = Array.isArray(msg.images) ? msg.images : [];

        for (const src of imgs) {
          if (!src || urlToZipPath.has(src)) continue;
          imageCounter++;
          const ext = detectImageExtension(src);
          const filename = `image_${String(imageCounter).padStart(3, '0')}.${ext}`;
          urlToZipPath.set(src, `images/${filename}`);

          try {
            updateHUD('Packaging ZIP Archive...', `Fetching image ${imageCounter}...`, (imageCounter / (imgs.length * messages.length || 1)) * 50);
            const arrayBuffer = await fetchImageAsArrayBuffer(src);
            if (arrayBuffer && arrayBuffer.byteLength > 0) {
              imgFolder.file(filename, arrayBuffer);
            }
          } catch (err) {
            console.warn(`[MarkItDown] Could not download image for ZIP: ${src}`, err);
          }
        }
      }

      // Build markdown with local relative image paths
      messages.forEach((msg, idx) => {
        const platformName = metadata.platform || 'Assistant';
        const roleLabel = msg.role === 'user' ? '👤 **User**' : `✦ **${platformName}**`;
        const timestamp = msg.timestamp ? ` — _${msg.timestamp}_` : '';

        lines.push(`### ${roleLabel}${timestamp}`);
        lines.push('');
        lines.push(msg.content);
        lines.push('');

        if (msg.images && Array.isArray(msg.images)) {
          msg.images.forEach((src, imgIdx) => {
            const relPath = urlToZipPath.get(src) || src;
            lines.push(`![Image ${imgIdx + 1}](${relPath})`);
            lines.push('');
          });
        }

        if (idx < messages.length - 1) {
          lines.push('---');
          lines.push('');
        }
      });

      const mdContent = lines.join('\n');
      const safeTitle = (metadata.title || 'chat_export').replace(/[/\\?%*:|"<>]/g, '_').trim();
      zip.file(`${safeTitle}.md`, mdContent);

      updateHUD('Packaging ZIP Archive...', 'Compressing archive...', 90);
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const zipFilename = `${safeTitle}_archive.zip`;
      await downloadBlob(zipBlob, zipFilename, 'application/zip');
      hideHUD('ZIP Package Exported!', true);
      return;
    }

    // Handle Base64 Image Mode
    if (imageMode === 'base64') {
      showHUD('Embedding Images...', 'Converting images to inline base64...');
      let totalImgs = 0;
      messages.forEach(m => { if (m.images) totalImgs += m.images.length; });
      let processedImgs = 0;

      for (const msg of messages) {
        if (msg.images && Array.isArray(msg.images)) {
          for (let i = 0; i < msg.images.length; i++) {
            const src = msg.images[i];
            if (src && !src.startsWith('data:')) {
              processedImgs++;
              updateHUD('Embedding Images...', `Converting image ${processedImgs}/${totalImgs}...`, (processedImgs / totalImgs) * 85);
              try {
                const b64 = await convertUrlToBase64(src);
                if (b64) msg.images[i] = b64;
              } catch {
                console.warn('[MarkItDown] Could not convert to base64:', src);
              }
            }
          }
        }
      }
    }

    // Build standard or embedded markdown
    messages.forEach((msg, idx) => {
      const platformName = metadata.platform || 'Assistant';
      const roleLabel = msg.role === 'user' ? '👤 **User**' : `✦ **${platformName}**`;
      const timestamp = msg.timestamp ? ` — _${msg.timestamp}_` : '';

      lines.push(`### ${roleLabel}${timestamp}`);
      lines.push('');
      lines.push(msg.content);
      lines.push('');

      if (msg.images && Array.isArray(msg.images) && msg.images.length > 0) {
        msg.images.forEach((src, imgIdx) => {
          if (src) {
            lines.push(`![Image ${imgIdx + 1}](${src})`);
            lines.push('');
          }
        });
      }

      if (idx < messages.length - 1) {
        lines.push('---');
        lines.push('');
      }
    });

    const markdownText = lines.join('\n');
    const safeFilename = `${(metadata.title || 'chat_export').replace(/[/\\?%*:|"<>]/g, '_').trim()}.md`;
    downloadContent(markdownText, safeFilename, 'text/markdown');
    hideHUD('Markdown Exported!', true);
    return markdownText;
  }

  /**
   * Helper: Parse inline markdown tokens into docx TextRun elements
   */
  function parseInlineDocxRuns(tokensOrText, docxModule, defaultColor = '1E293B', inherited = {}) {
    const { TextRun, ShadingType } = docxModule;
    const runs = [];

    let tokens;
    if (typeof tokensOrText === 'string') {
      if (typeof marked !== 'undefined' && marked.Lexer && typeof marked.Lexer.lexInline === 'function') {
        try {
          tokens = marked.Lexer.lexInline(tokensOrText);
        } catch {
          tokens = [{ type: 'text', text: tokensOrText }];
        }
      } else {
        tokens = [{ type: 'text', text: tokensOrText }];
      }
    } else if (Array.isArray(tokensOrText)) {
      tokens = tokensOrText;
    } else {
      return runs;
    }

    for (const token of tokens) {
      if (!token) continue;
      const type = token.type;

      if (type === 'text') {
        const text = token.text || '';
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
          runs.push(
            new TextRun({
              text: lines[i],
              bold: inherited.bold || false,
              italics: inherited.italics || false,
              strike: inherited.strike || false,
              underline: inherited.underline || undefined,
              color: inherited.color || defaultColor,
              size: inherited.size || 22,
              font: inherited.font || 'Segoe UI',
              break: i > 0 ? 1 : 0
            })
          );
        }
      } else if (type === 'strong') {
        const subRuns = parseInlineDocxRuns(token.tokens || token.text, docxModule, defaultColor, {
          ...inherited,
          bold: true
        });
        runs.push(...subRuns);
      } else if (type === 'em') {
        const subRuns = parseInlineDocxRuns(token.tokens || token.text, docxModule, defaultColor, {
          ...inherited,
          italics: true
        });
        runs.push(...subRuns);
      } else if (type === 'del') {
        const subRuns = parseInlineDocxRuns(token.tokens || token.text, docxModule, '94A3B8', {
          ...inherited,
          strike: true
        });
        runs.push(...subRuns);
      } else if (type === 'codespan') {
        runs.push(
          new TextRun({
            text: ` ${token.text} `,
            font: 'Consolas',
            size: 20,
            color: 'E11D48',
            shading: { fill: 'F1F5F9', type: ShadingType.CLEAR }
          })
        );
      } else if (type === 'link') {
        const linkText = token.text || token.href || 'link';
        const subRuns = parseInlineDocxRuns(token.tokens || linkText, docxModule, '2563EB', {
          ...inherited,
          color: '2563EB',
          underline: {}
        });
        runs.push(...subRuns);
      } else if (type === 'br') {
        runs.push(new TextRun({ text: '', break: 1 }));
      } else if (type === 'escape') {
        runs.push(
          new TextRun({
            text: token.text || '',
            color: inherited.color || defaultColor,
            bold: inherited.bold || false,
            italics: inherited.italics || false
          })
        );
      } else if (token.tokens && Array.isArray(token.tokens)) {
        runs.push(...parseInlineDocxRuns(token.tokens, docxModule, defaultColor, inherited));
      } else if (token.text) {
        runs.push(
          new TextRun({
            text: token.text,
            color: inherited.color || defaultColor,
            bold: inherited.bold || false,
            italics: inherited.italics || false
          })
        );
      }
    }

    return runs;
  }

  /**
   * Helper: Render parsed markdown block tokens into docx Paragraphs / Tables
   */
  function renderMarkdownTokensToDocx(content, docxModule, docChildren, emeraldGreen, darkGray, codeBg, codeBorder) {
    const {
      Paragraph,
      TextRun,
      Table,
      TableRow,
      TableCell,
      HeadingLevel,
      BorderStyle,
      WidthType,
      ShadingType
    } = docxModule;

    if (!content || typeof content !== 'string') return;

    let tokens = [];
    if (typeof marked !== 'undefined' && typeof marked.lexer === 'function') {
      try {
        tokens = marked.lexer(content);
      } catch (e) {
        console.warn('[MarkItDown] marked.lexer error:', e);
      }
    }

    // Fallback if marked.lexer produced no tokens
    if (!tokens || tokens.length === 0) {
      const paras = content.split(/\n{2,}/);
      for (const p of paras) {
        if (!p.trim()) continue;
        docChildren.push(
          new Paragraph({
            spacing: { before: 80, after: 120 },
            lineSpacing: 276,
            children: [new TextRun({ text: p.trim(), size: 22, color: darkGray })]
          })
        );
      }
      return;
    }

    for (const token of tokens) {
      if (!token) continue;

      switch (token.type) {
        case 'heading': {
          let level = HeadingLevel.HEADING_2;
          if (token.depth === 1) level = HeadingLevel.HEADING_1;
          else if (token.depth === 2) level = HeadingLevel.HEADING_2;
          else if (token.depth === 3) level = HeadingLevel.HEADING_3;
          else if (token.depth === 4) level = HeadingLevel.HEADING_4;
          else if (token.depth === 5) level = HeadingLevel.HEADING_5;
          else if (token.depth >= 6) level = HeadingLevel.HEADING_6;

          const headingRuns = parseInlineDocxRuns(token.tokens || token.text, docxModule, darkGray);
          headingRuns.forEach((r) => { r.bold = true; });

          docChildren.push(
            new Paragraph({
              heading: level,
              spacing: { before: 240, after: 100 },
              children: headingRuns
            })
          );
          break;
        }

        case 'paragraph': {
          const paraRuns = parseInlineDocxRuns(token.tokens || token.text, docxModule, darkGray);
          if (paraRuns.length > 0) {
            docChildren.push(
              new Paragraph({
                spacing: { before: 60, after: 120 },
                lineSpacing: 276,
                children: paraRuns
              })
            );
          }
          break;
        }

        case 'code': {
          const codeLines = (token.text || '').split('\n');
          const codeRuns = [];
          if (token.lang) {
            codeRuns.push(
              new TextRun({
                text: `[${token.lang.toUpperCase()}]\n`,
                font: 'Consolas',
                bold: true,
                size: 16,
                color: emeraldGreen
              })
            );
          }

          for (let i = 0; i < codeLines.length; i++) {
            codeRuns.push(
              new TextRun({
                text: codeLines[i] || ' ',
                font: 'Consolas',
                size: 18,
                color: '334155',
                break: (i > 0 || token.lang) ? 1 : 0
              })
            );
          }

          docChildren.push(
            new Paragraph({
              shading: { fill: codeBg, type: ShadingType.CLEAR },
              border: {
                left: { style: BorderStyle.SINGLE, size: 24, color: emeraldGreen },
                top: { style: BorderStyle.SINGLE, size: 4, color: codeBorder },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: codeBorder },
                right: { style: BorderStyle.SINGLE, size: 4, color: codeBorder }
              },
              spacing: { before: 120, after: 140 },
              children: codeRuns
            })
          );
          break;
        }

        case 'blockquote': {
          const quoteText = token.text || '';
          const quoteLines = quoteText.split('\n');
          for (const line of quoteLines) {
            if (!line.trim()) continue;
            docChildren.push(
              new Paragraph({
                indent: { left: 720 },
                border: {
                  left: { style: BorderStyle.SINGLE, size: 24, color: emeraldGreen }
                },
                spacing: { before: 60, after: 60 },
                children: parseInlineDocxRuns(line.trim(), docxModule, '475569', { italics: true })
              })
            );
          }
          break;
        }

        case 'list': {
          const items = Array.isArray(token.items) ? token.items : [];
          for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
            const item = items[itemIdx];
            const itemText = item.text || '';
            const itemRuns = parseInlineDocxRuns(item.tokens || itemText, docxModule, darkGray);

            if (token.ordered) {
              itemRuns.unshift(
                new TextRun({
                  text: `${(token.start || 1) + itemIdx}. `,
                  bold: true,
                  color: darkGray
                })
              );
              docChildren.push(
                new Paragraph({
                  indent: { left: 400 },
                  spacing: { before: 40, after: 40 },
                  children: itemRuns
                })
              );
            } else {
              docChildren.push(
                new Paragraph({
                  bullet: { level: 0 },
                  spacing: { before: 40, after: 40 },
                  children: itemRuns
                })
              );
            }
          }
          break;
        }

        case 'table': {
          const headerCells = (token.header || []).map((cell) => {
            return new TableCell({
              shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
              children: [
                new Paragraph({
                  children: parseInlineDocxRuns(cell.tokens || cell.text || '', docxModule, darkGray, { bold: true })
                })
              ]
            });
          });

          const tableRows = [
            new TableRow({
              tableHeader: true,
              children: headerCells
            })
          ];

          const rows = Array.isArray(token.rows) ? token.rows : [];
          for (const row of rows) {
            const rowCells = (row || []).map((cell) => {
              return new TableCell({
                children: [
                  new Paragraph({
                    children: parseInlineDocxRuns(cell.tokens || cell.text || '', docxModule, darkGray)
                  })
                ]
              });
            });
            tableRows.push(new TableRow({ children: rowCells }));
          }

          docChildren.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: tableRows
            })
          );
          docChildren.push(new Paragraph({ spacing: { after: 120 } }));
          break;
        }

        case 'hr': {
          docChildren.push(
            new Paragraph({
              border: {
                bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' }
              },
              spacing: { before: 120, after: 120 }
            })
          );
          break;
        }

        case 'space':
          break;

        default: {
          if (token.text) {
            docChildren.push(
              new Paragraph({
                spacing: { before: 60, after: 60 },
                children: parseInlineDocxRuns(token.tokens || token.text, docxModule, darkGray)
              })
            );
          }
          break;
        }
      }
    }
  }

  // =========================================================================
  // 2. MICROSOFT WORD (.DOCX) EXPORT (Client-Side docx Compilation)
  // =========================================================================

  /**
   * Export conversation as styled Word document (.docx)
   *
   * @param {Array} messages
   * @param {Object} metadata
   */
  async function exportToWord(messages, metadata = {}) {
    messages = consolidateTurns(messages);
    if (typeof docx === 'undefined') {
      throw new Error('docx library is not loaded');
    }

    showHUD('Generating Word Document...', 'Compiling OpenXML elements & styling...');

    const {
      Document,
      Paragraph,
      TextRun,
      Table,
      TableRow,
      TableCell,
      HeadingLevel,
      AlignmentType,
      WidthType,
      ShadingType,
      TableOfContents,
      Bookmark,
      Packer
    } = docx;

    const emeraldGreen = '10B981';
    const darkGray = '1E293B';
    const codeBg = 'F5F5F5';
    const codeBorder = 'DDDDDD';

    const docChildren = [];

    // 1. Document Title
    docChildren.push(
      new Paragraph({
        text: metadata.title || 'AI Chat Export',
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 120 }
      })
    );

    // 2. NeoSparkX Subtitle
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 },
        children: [
          new TextRun({
            text: 'Exported using MarkItDown by NeoSparkX',
            italics: true,
            color: '64748B',
            size: 18 // 9pt
          })
        ]
      })
    );

    // 3. Metadata Table
    const metaTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            new TableCell({
              shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
              children: [new Paragraph({ children: [new TextRun({ text: 'Field', bold: true, color: darkGray })] })]
            }),
            new TableCell({
              shading: { fill: 'F1F5F9', type: ShadingType.CLEAR },
              children: [new Paragraph({ children: [new TextRun({ text: 'Value', bold: true, color: darkGray })] })]
            })
          ]
        }),
        createMetaRow('Platform', metadata.platform || 'Unknown'),
        createMetaRow('Source URL', metadata.url || 'N/A'),
        createMetaRow('Export Date', metadata.exportedAt || new Date().toLocaleString()),
        createMetaRow('Message Count', String(messages.length))
      ]
    });
    docChildren.push(metaTable);
    docChildren.push(new Paragraph({ spacing: { after: 360 } }));

    // 4. Clickable Table of Contents
    docChildren.push(
      new Paragraph({
        text: 'Table of Contents',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 140 }
      })
    );
    docChildren.push(
      new TableOfContents('Summary of Turns', {
        hyperlink: true,
        headingStyleRange: '2-3'
      })
    );
    docChildren.push(new Paragraph({ spacing: { after: 400 } }));

    function createMetaRow(field, val) {
      return new TableRow({
        children: [
          new TableCell({
            width: { size: 30, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: field, bold: true, size: 18 })] })]
          }),
          new TableCell({
            width: { size: 70, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [new TextRun({ text: val, size: 18 })] })]
          })
        ]
      });
    }

    // 5. Message Turns
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const isUser = msg.role === 'user';
      const roleName = isUser ? 'User' : (metadata.platform || 'Assistant');
      const turnTitle = `Turn ${i + 1}: ${roleName}`;
      const bookmarkId = `turn_bookmark_${i + 1}`;

      updateHUD('Generating Word Document...', `Formatting message ${i + 1}/${messages.length}...`, ((i + 1) / messages.length) * 85);

      // Section Heading with Bookmark
      docChildren.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 360, after: 160 },
          children: [
            new Bookmark({
              id: bookmarkId,
              children: [
                new TextRun({
                  text: turnTitle,
                  bold: true,
                  color: isUser ? '2563EB' : emeraldGreen
                })
              ]
            }),
            new TextRun({
              text: msg.timestamp ? `  (${msg.timestamp})` : '',
              italics: true,
              size: 16,
              color: '94A3B8'
            })
          ]
        })
      );

      // Content paragraphs, code blocks, tables, and lists via marked.lexer
      const content = msg.content || '';
      renderMarkdownTokensToDocx(content, docx, docChildren, emeraldGreen, darkGray, codeBg, codeBorder);

      // Embed any attached images into Word document
      if (msg.images && Array.isArray(msg.images) && msg.images.length > 0) {
        for (const imgSrc of msg.images) {
          try {
            const imgBuffer = await fetchImageAsArrayBuffer(imgSrc);
            if (imgBuffer && imgBuffer.byteLength > 0 && docx.ImageRun) {
              docChildren.push(
                new Paragraph({
                  spacing: { before: 140, after: 140 },
                  children: [
                    new docx.ImageRun({
                      data: imgBuffer,
                      transformation: { width: 460, height: 280 }
                    })
                  ]
                })
              );
            }
          } catch (imgErr) {
            console.warn('[MarkItDown] Word image embedding error:', imgErr);
          }
        }
      }
    }

    // Build Word Document
    const doc = new Document({
      title: metadata.title || 'AI Chat Export',
      description: 'Exported using MarkItDown Companion by NeoSparkX',
      sections: [
        {
          properties: {},
          children: docChildren
        }
      ]
    });

    updateHUD('Generating Word Document...', 'Packaging .docx binary...', 95);
    const blob = await Packer.toBlob(doc);
    const safeFilename = `${(metadata.title || 'chat_export').replace(/[/\\?%*:|"<>]/g, '_').trim()}.docx`;
    await downloadBlob(blob, safeFilename, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    hideHUD('Word Document Exported!', true);
  }

  // =========================================================================
  // 3. RETINA IMAGE SNAPSHOT (.PNG via Offscreen html2canvas)
  // =========================================================================

  /**
   * Export conversation as high-resolution Retina PNG snapshot
   *
   * @param {Array} messages
   * @param {Object} metadata
   * @param {Object} options
   */
  async function exportToImage(messages, metadata = {}) {
    messages = consolidateTurns(messages);
    if (typeof html2canvas === 'undefined') {
      throw new Error('html2canvas library is not loaded');
    }

    showHUD('Generating Retina Snapshot...', 'Rendering offscreen layout...');

    // 1. Create Offscreen Container
    const offscreen = document.createElement('div');
    offscreen.id = 'markitdown-retina-snapshot-container';
    offscreen.style.cssText = `
      position: fixed;
      left: -100000px;
      top: 0;
      width: 820px;
      background: #FFFFFF;
      color: #0F172A;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      padding: 32px 36px;
      box-sizing: border-box;
      z-index: -9999;
    `;

    // 2. Build HTML Content matching MarkItDown Brutalist theme
    let html = `
      <div style="border-bottom: 2px solid #E2E8F0; padding-bottom: 16px; margin-bottom: 24px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
          <h1 style="font-size: 22px; font-weight: 800; color: #0F172A; margin: 0; letter-spacing: -0.02em;">
            ${escapeHtml(metadata.title || 'AI Chat Export')}
          </h1>
          <span style="background: #10B981; color: #FFFFFF; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 4px; text-transform: uppercase;">
            ${escapeHtml(metadata.platform || 'AI CHAT')}
          </span>
        </div>
        <div style="font-size: 11px; color: #64748B; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">
          Exported using MarkItDown by NeoSparkX · ${escapeHtml(metadata.exportedAt || new Date().toLocaleString())}
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 16px;">
    `;

    for (const msg of messages) {
      const isUser = msg.role === 'user';
      const roleBg = isUser ? '#F8FAFC' : '#FFFFFF';
      const roleBorder = isUser ? '#3B82F6' : '#10B981';
      const roleColor = isUser ? '#2563EB' : '#059669';
      const roleName = isUser ? '👤 You Asked' : `✦ ${metadata.platform || 'Assistant'}`;

      const formattedBody = renderMarkdownWithMath(msg.content || '') || escapeHtml(msg.content || '');

      let imagesHtml = '';
      if (msg.images && Array.isArray(msg.images) && msg.images.length > 0) {
        imagesHtml = `
          <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px;">
            ${msg.images.map((src) => `
              <img src="${escapeHtml(src)}" style="max-width: 100%; max-height: 360px; border-radius: 4px; border: 1px solid #CBD5E1; object-fit: contain;" crossOrigin="anonymous" />
            `).join('')}
          </div>
        `;
      }

      html += `
        <div style="background: ${roleBg}; border: 1px solid #E2E8F0; border-left: 4px solid ${roleBorder}; padding: 16px; border-radius: 6px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px;">
            <span style="font-size: 11px; font-weight: 700; color: ${roleColor}; text-transform: uppercase; letter-spacing: 0.06em;">
              ${roleName}
            </span>
            <span style="font-size: 10px; color: #94A3B8;">${escapeHtml(msg.timestamp || '')}</span>
          </div>
          <div style="font-size: 13px; line-height: 1.6; color: #334155; word-break: break-word;">
            ${formattedBody}
          </div>
          ${imagesHtml}
        </div>
      `;
    }

    html += `
      </div>
      <div style="margin-top: 24px; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 12px; font-size: 10px; color: #94A3B8; font-weight: 600;">
        MarkItDown Companion · Vector Snapshot · markitdown.neosparkx.com
      </div>
    `;

    offscreen.innerHTML = html;
    document.body.appendChild(offscreen);

    try {
      // Font readiness barrier
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Convert image tags to data URLs via convertUrlToBase64 to prevent canvas taint
      const allImgs = offscreen.querySelectorAll('img');
      for (const imgEl of allImgs) {
        const src = imgEl.getAttribute('src');
        if (src && !src.startsWith('data:')) {
          try {
            const b64 = await convertUrlToBase64(src);
            if (b64 && b64.startsWith('data:')) {
              imgEl.src = b64;
            }
          } catch {
            // Ignore failure, let natural load proceed
          }
        }
      }

      // Preload images inside offscreen container
      if (allImgs.length > 0) {
        await Promise.all(
          Array.from(allImgs).map(
            (img) =>
              new Promise((resolve) => {
                if (img.complete) resolve();
                img.onload = resolve;
                img.onerror = resolve;
              })
          )
        );
      }

      updateHUD('Generating Retina Snapshot...', 'Capturing 2x Retina canvas...', 70);

      const canvas = await html2canvas(offscreen, {
        scale: Math.max(2, window.devicePixelRatio || 2),
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#FFFFFF'
      });

      updateHUD('Generating Retina Snapshot...', 'Saving PNG file...', 95);

      const dataUrl = canvas.toDataURL('image/png');
      const safeFilename = `${(metadata.title || 'chat_snapshot').replace(/[/\\?%*:|"<>]/g, '_').trim()}.png`;

      chrome.runtime.sendMessage({
        type: 'DOWNLOAD_FILE',
        dataUrl,
        filename: safeFilename
      });

      hideHUD('Retina PNG Snapshot Exported!', true);
    } finally {
      if (offscreen.parentNode) {
        offscreen.parentNode.removeChild(offscreen);
      }
    }
  }

  // =========================================================================
  // 4. VECTOR PDF EXPORT (via preview.html with KaTeX & print CSS)
  // =========================================================================

  /**
   * Export conversation as clean Vector PDF
   *
   * @param {Array} messages
   * @param {Object} metadata
   */
  async function exportToPDF(messages, metadata = {}) {
    messages = consolidateTurns(messages);
    const hasImages = Array.isArray(messages) && messages.some((m) =>
      (m.images && m.images.length > 0) ||
      (m.htmlContent && m.htmlContent.includes('<img')) ||
      (Array.isArray(m.contents) && m.contents.some((b) =>
        b?.type === 'image' || b?.type === 'image_group' || b?.attachment?.mime_type?.startsWith('image/')
      ))
    );
    if (hasImages) {
      showHUD('Preparing Vector PDF...', 'Opening print preview with embedded high-res media & KaTeX math...');
    } else {
      showHUD('Preparing Vector PDF...', 'Opening print preview tab with KaTeX math...');
    }

    const exportMetadata = {
      title: metadata.title || 'AI Chat Export',
      platform: metadata.platform || 'Unknown',
      url: metadata.url || window.location.href,
      exportedAt: metadata.exportedAt || new Date().toISOString(),
      autoPrint: true
    };

    chrome.runtime.sendMessage({
      type: 'OPEN_CUSTOM_EXPORT',
      messages,
      metadata: exportMetadata
    }, (response) => {
      if (chrome.runtime.lastError || (response && !response.success)) {
        hideHUD('PDF Preview failed to open', false);
      } else {
        hideHUD('PDF Preview Ready!', true);
      }
    });
  }

  // =========================================================================
  // HELPER UTILITIES
  // =========================================================================

  function detectImageExtension(url) {
    if (!url) return 'png';
    if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) return 'jpg';
    if (url.startsWith('data:image/png')) return 'png';
    if (url.startsWith('data:image/webp')) return 'webp';
    if (url.startsWith('data:image/gif')) return 'gif';

    const match = url.match(/\.([a-zA-Z0-9]+)(?:[?#]|$)/);
    if (match) {
      const ext = match[1].toLowerCase();
      if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
        return ext === 'jpeg' ? 'jpg' : ext;
      }
    }
    return 'png';
  }

  async function fetchImageAsArrayBuffer(url) {
    if (!url) return null;
    // Data URI
    if (url.startsWith('data:')) {
      const parts = url.split(',');
      const byteString = atob(parts[1] || parts[0]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      return ab;
    }

    // Remote URL: Try direct fetch first
    try {
      const res = await fetch(url);
      if (res.ok) {
        return await res.arrayBuffer();
      }
    } catch {
      // CORS or network failure, fall through to background service worker
    }

    // Fallback: Ask background service worker (which has host_permissions)
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      const base64Data = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_BASE64', url }, (res) => {
          if (chrome.runtime.lastError || !res || !res.base64) {
            resolve(null);
          } else {
            resolve(res.base64);
          }
        });
      });

      if (base64Data) {
        const parts = base64Data.split(',');
        const raw = atob(parts[1] || parts[0]);
        const ab = new ArrayBuffer(raw.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < raw.length; i++) {
          ia[i] = raw.charCodeAt(i);
        }
        return ab;
      }
    }

    return null;
  }

  async function convertUrlToBase64(url) {
    if (!url || url.startsWith('data:')) return url;
    try {
      const res = await fetch(url, { credentials: 'omit' });
      if (res.ok) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct.startsWith('image/') || ct.includes('octet-stream')) {
          const blob = await res.blob();
          const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
            return dataUrl;
          }
        }
      }
    } catch {
      // CORS or network error, fall through to background worker
    }

    // Fallback to background worker
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        const base64Data = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_BASE64', url }, (res) => {
            if (chrome.runtime.lastError || !res || !res.base64) {
              resolve(null);
            } else {
              resolve(res.base64);
            }
          });
        });
        if (base64Data && base64Data.startsWith('data:image/')) return base64Data;
      } catch {
        // Fall back to original url
      }
    }

    return url;
  }

  function downloadContent(content, filename, mimeType = 'text/markdown') {
    const safeFilename = filename.replace(/[/\\?%*:|"<>]/g, '_').trim() || 'export.md';
    chrome.runtime.sendMessage({
      type: 'DOWNLOAD_FILE',
      content,
      filename: safeFilename,
      mimeType
    });
  }

  async function downloadBlob(blob, filename, mimeType) {
    const safeFilename = filename.replace(/[/\\?%*:|"<>]/g, '_').trim() || 'export.bin';
    const reader = new FileReader();
    const dataUrl = await new Promise((resolve, reject) => {
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    chrome.runtime.sendMessage({
      type: 'DOWNLOAD_FILE',
      dataUrl,
      filename: safeFilename,
      mimeType
    });
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function extractCleanText(node) {
    if (!node) return '';
    const clone = node.cloneNode(true);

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

    // Preserve code inside artifact blocks before removing UI chrome
    clone.querySelectorAll('.artifact-block, [data-testid="artifact-preview"]').forEach(art => {
      const codeEl = art.querySelector('pre, code');
      if (codeEl) {
        art.replaceWith(codeEl);
      } else {
        art.remove();
      }
    });

    clone.querySelectorAll('script, style, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block-cell, [data-testid="tool-call"], [data-testid="action-block"], [class*="tool-call"], div[class*="thinking"], .thinking, .thought, .sr-only, .visually-hidden').forEach(el => el.remove());

    // Handle KaTeX formulas
    clone.querySelectorAll('.katex').forEach(katexEl => {
      const annotation = katexEl.querySelector('annotation[encoding="application/x-tex"], annotation');
      if (annotation) {
        const latex = annotation.textContent.trim();
        const isDisplay = !!katexEl.closest('.katex-display');
        const replacement = isDisplay ? `\n$$\n${latex}\n$$\n` : ` $${latex}$ `;
        const displayParent = katexEl.closest('.katex-display');
        if (displayParent) {
          displayParent.replaceWith(document.createTextNode(replacement));
        } else {
          katexEl.replaceWith(document.createTextNode(replacement));
        }
      }
    });

    let text = clone.innerText || clone.textContent || '';
    text = text.replace(/^(You|ChatGPT|Claude|Gemini|DeepSeek|Grok|Assistant) said:[\s\r\n]*/i, '');
    text = text.replace(/\n{3,}/g, '\n\n');
    return text.trim();
  }

  // =========================================================================
  // HUD (Heads-Up Display Progress Card)
  // =========================================================================

  let activeHudEl = null;

  function showHUD(title = 'Exporting Conversation...', detail = 'Processing messages & media...') {
    if (activeHudEl) {
      updateHUD(title, detail);
      return;
    }

    activeHudEl = document.createElement('div');
    activeHudEl.id = 'markitdown-export-hud';
    activeHudEl.className = 'markitdown-hud-overlay';
    activeHudEl.innerHTML = `
      <div class="markitdown-hud-backdrop"></div>
      <div class="markitdown-hud-card">
        <div class="markitdown-hud-header">
          <div class="markitdown-hud-brand">
            <span class="markitdown-hud-sparkle">⚡</span>
            <span class="markitdown-hud-title">MARKITDOWN EXPORT</span>
          </div>
          <span class="markitdown-hud-status-badge">PROCESSING</span>
        </div>
        <div class="markitdown-hud-subtext">${escapeHtml(title)}</div>
        <div class="markitdown-hud-progress-track">
          <div class="markitdown-hud-progress-fill indeterminate"></div>
        </div>
        <div class="markitdown-hud-footer">
          <span class="markitdown-hud-detail">${escapeHtml(detail)}</span>
          <span class="markitdown-hud-pct"></span>
        </div>
      </div>
    `;

    document.body.appendChild(activeHudEl);
  }

  function updateHUD(title, detail, percent) {
    if (!activeHudEl) {
      showHUD(title, detail);
      return;
    }
    const subtext = activeHudEl.querySelector('.markitdown-hud-subtext');
    const detailEl = activeHudEl.querySelector('.markitdown-hud-detail');
    const fillEl = activeHudEl.querySelector('.markitdown-hud-progress-fill');
    const pctEl = activeHudEl.querySelector('.markitdown-hud-pct');

    if (subtext && title) subtext.textContent = title;
    if (detailEl && detail) detailEl.textContent = detail;

    if (typeof percent === 'number' && fillEl) {
      fillEl.classList.remove('indeterminate');
      fillEl.style.width = `${Math.min(100, Math.max(0, percent))}%`;
      if (pctEl) pctEl.textContent = `${Math.round(percent)}%`;
    }
  }

  function hideHUD(message = 'Export Complete!', isSuccess = true) {
    if (!activeHudEl) return;
    const card = activeHudEl.querySelector('.markitdown-hud-card');
    const badge = activeHudEl.querySelector('.markitdown-hud-status-badge');
    const subtext = activeHudEl.querySelector('.markitdown-hud-subtext');
    const detail = activeHudEl.querySelector('.markitdown-hud-detail');

    if (card) {
      card.classList.add(isSuccess ? 'success' : 'error');
    }
    if (badge) {
      badge.textContent = isSuccess ? 'COMPLETE' : 'FAILED';
    }
    if (subtext) {
      subtext.textContent = message;
    }
    if (detail) {
      detail.textContent = isSuccess ? 'File ready & downloaded' : 'Please check console for details';
    }

    const currentHud = activeHudEl;
    activeHudEl = null;

    setTimeout(() => {
      if (currentHud && currentHud.parentNode) {
        currentHud.style.transition = 'opacity 0.25s ease-out';
        currentHud.style.opacity = '0';
        setTimeout(() => {
          if (currentHud.parentNode) currentHud.parentNode.removeChild(currentHud);
        }, 250);
      }
    }, isSuccess ? 850 : 2500);
  }

  return {
    exportToMarkdown,
    exportToWord,
    exportToImage,
    exportToPDF,
    downloadContent,
    downloadBlob,
    extractCleanText,
    getPlatformIcon,
    consolidateTurns,
    normalizeMathSyntax,
    renderMarkdownWithMath,
    convertUrlToBase64,
    showHUD,
    updateHUD,
    hideHUD
  };
})();
