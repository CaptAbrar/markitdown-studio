/**
 * MarkItDown Companion — Custom Export & Vector PDF Preview (v2)
 * Renders conversation turns with math-safe Markdown + KaTeX, structured ChatGPT blocks
 * (images, image groups, Canvas/writing blocks, vector SVG charts, delivered files,
 * shopping cards, attachments, thinking blocks), background image recovery, and print readiness.
 */

/* global chrome, ChatExporter, marked, renderMathInElement */

;(function () {
  'use strict'

  const STORAGE_KEY = 'markitdown_custom_export'
  const CHART_COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48', '#0891b2']

  let allMessages = []
  let metadata = {}
  let selectedIndices = new Set()
  let includeThinking = false
  let hasPrintedForCurrentPayload = false

  // ===== DOM References =====
  const container = document.getElementById('messages-container')
  const emptyState = document.getElementById('empty-state')
  const chatTitle = document.getElementById('chat-title')
  const platformBadge = document.getElementById('platform-badge')
  const itemCount = document.getElementById('item-count')
  const selectAllCheckbox = document.getElementById('select-all-checkbox')
  const exportMdBtn = document.getElementById('export-md-btn')
  const exportDocxBtn = document.getElementById('export-docx-btn')
  const exportPngBtn = document.getElementById('export-png-btn')
  const exportPdfBtn = document.getElementById('export-pdf-btn')
  const fontSizeSelect = document.getElementById('font-size-select')
  const imageModeSelect = document.getElementById('image-mode-select')
  const thinkingToggleGroup = document.getElementById('thinking-toggle-group')
  const includeThinkingCheckbox = document.getElementById('include-thinking-checkbox')

  // ===== Init =====
  function init() {
    selectAllCheckbox.addEventListener('change', handleSelectAll)
    exportMdBtn.addEventListener('click', () => handleExport('markdown'))
    if (exportDocxBtn) exportDocxBtn.addEventListener('click', () => handleExport('docx'))
    if (exportPngBtn) exportPngBtn.addEventListener('click', () => handleExport('png'))
    exportPdfBtn.addEventListener('click', () => handleExport('pdf'))
    fontSizeSelect.addEventListener('change', handleFontSizeChange)

    if (includeThinkingCheckbox) {
      includeThinkingCheckbox.addEventListener('change', () => {
        includeThinking = includeThinkingCheckbox.checked
        document.body.classList.toggle('show-thinking', includeThinking)
      })
    }

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[STORAGE_KEY]) {
        hasPrintedForCurrentPayload = false
        loadData()
      }
    })

    loadData()
  }

  function loadData() {
    chrome.storage.local.get({ [STORAGE_KEY]: null }, (data) => {
      const payload = data[STORAGE_KEY]
      if (!payload || !payload.messages || payload.messages.length === 0) {
        showEmpty()
        return
      }

      emptyState.style.display = 'none'

      allMessages = (typeof ChatExporter !== 'undefined' && typeof ChatExporter.consolidateTurns === 'function')
        ? ChatExporter.consolidateTurns(payload.messages)
        : payload.messages
      metadata = payload.metadata || {}

      chatTitle.textContent = metadata.title || 'AI Chat Export'
      document.title = metadata.title || 'AI Chat Export'
      platformBadge.textContent = metadata.platform || 'Unknown Platform'

      const printTitle = document.getElementById('print-header-title')
      if (printTitle) printTitle.textContent = metadata.title || 'AI Chat Export'
      const printDate = document.getElementById('print-header-date')
      if (printDate) {
        const d = metadata.exportedAt ? new Date(metadata.exportedAt) : new Date()
        printDate.textContent = d.toLocaleDateString()
      }

      const hasAnyThinking = allMessages.some((m) =>
        Array.isArray(m.contents) && m.contents.some((b) => b?.type === 'thinking' && b.content?.trim())
      )
      if (thinkingToggleGroup) {
        thinkingToggleGroup.style.display = hasAnyThinking ? '' : 'none'
      }
      document.body.classList.toggle('show-thinking', includeThinking)

      selectedIndices.clear()
      allMessages.forEach((_, i) => selectedIndices.add(i))

      renderCards()
      renderFallbackMath()
      updateUI()

      if (metadata.autoPrint && !hasPrintedForCurrentPayload) {
        hasPrintedForCurrentPayload = true
        prepareForPrint().then(() => {
          window.print()
        })
      }
    })
  }

  // ===== Background Image Recovery & Print Readiness =====
  function fetchImageViaServiceWorker(url) {
    return new Promise((resolve) => {
      if (!url || url.startsWith('data:') || typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        resolve(null)
        return
      }
      try {
        chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_AS_BASE64', url }, (res) => {
          if (chrome.runtime.lastError || !res?.success || !res.base64) {
            resolve(null)
          } else {
            resolve(res.base64)
          }
        })
      } catch {
        resolve(null)
      }
    })
  }

  function attachImageWithFallback(imgEl, primaryUrl, fallbackUrl = null) {
    imgEl.dataset.originalSrc = primaryUrl || ''
    if (fallbackUrl) imgEl.dataset.fallbackSrc = fallbackUrl
    imgEl.dataset.recoveryStep = '0'

    imgEl.addEventListener('error', async () => {
      const step = Number(imgEl.dataset.recoveryStep || '0')

      // Step 1: Try alternate URL (e.g. full imageUrl if thumbnailUrl failed)
      if (step < 1 && fallbackUrl && fallbackUrl !== imgEl.src) {
        imgEl.dataset.recoveryStep = '1'
        imgEl.src = fallbackUrl
        return
      }

      // Step 2: Recover via background service worker (bypasses CORS / hotlink restrictions)
      if (step < 2) {
        imgEl.dataset.recoveryStep = '2'
        const targetUrl = primaryUrl || fallbackUrl || ''
        if (/^https?:\/\//i.test(targetUrl)) {
          const b64 = await fetchImageViaServiceWorker(targetUrl)
          if (b64 && b64.startsWith('data:image/')) {
            imgEl.src = b64
            return
          }
        }
      }

      // Step 3: Cleanly hide only after all recovery paths fail
      imgEl.dataset.recoveryStep = '3'
      imgEl.classList.add('img-load-failed')
      const figure = imgEl.closest('figure')
      if (figure && !figure.querySelector('figcaption')) {
        figure.style.display = 'none'
      } else {
        imgEl.style.display = 'none'
      }
    })

    imgEl.src = primaryUrl
  }

  async function awaitSingleImage(img, timeoutMs = 8000) {
    if (img.classList.contains('img-load-failed')) return
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        try { await img.decode() } catch {}
      }
      return
    }

    // If an inline markdown <img> failed before listeners were attached, attempt SW recovery
    if (img.complete && img.naturalWidth === 0 && !img.dataset.swTried) {
      const src = img.getAttribute('src') || ''
      if (/^https?:\/\//i.test(src)) {
        img.dataset.swTried = '1'
        const b64 = await fetchImageViaServiceWorker(src)
        if (b64 && b64.startsWith('data:image/')) {
          img.src = b64
        }
      }
    }

    if (img.complete && img.naturalWidth > 0) return

    await new Promise((resolve) => {
      const timer = setTimeout(resolve, timeoutMs)
      const done = () => {
        clearTimeout(timer)
        resolve()
      }
      img.addEventListener('load', done, { once: true })
      img.addEventListener('error', () => {
        // Give error handler a brief moment if it initiates SW recovery
        setTimeout(() => {
          if (img.complete && img.naturalWidth > 0) {
            done()
          } else if (Number(img.dataset.recoveryStep || '0') >= 3 || img.dataset.swTried === '1') {
            done()
          } else {
            img.addEventListener('load', done, { once: true })
            setTimeout(done, 4000)
          }
        }, 120)
      }, { once: true })
    })
  }

  async function prepareForPrint() {
    // 1. Wait for web fonts & KaTeX math fonts (capped at 4s so offline environments never hang)
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 4000))
      ])
    }

    // 2. Ensure all visible images in selected turns are loaded & decoded (capped at 12s)
    const imgs = Array.from(container.querySelectorAll('.turn-card.selected img'))
    if (imgs.length > 0) {
      await Promise.race([
        Promise.all(imgs.map((img) => awaitSingleImage(img, 8000))),
        new Promise((r) => setTimeout(r, 12000))
      ])
    }

    // 3. Re-check any inline markdown images that still had naturalWidth === 0
    for (const img of imgs) {
      if (!img.classList.contains('platform-icon-img') && img.naturalWidth === 0 && !img.dataset.swTried) {
        const src = img.getAttribute('src') || ''
        if (/^https?:\/\//i.test(src)) {
          img.dataset.swTried = '1'
          const b64 = await fetchImageViaServiceWorker(src)
          if (b64 && b64.startsWith('data:image/')) {
            img.src = b64
            await awaitSingleImage(img, 3000)
          }
        }
      }
    }

    // 4. Two animation frames for final KaTeX & image layout reflow before print dialog
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  }

  // ===== Render Markdown Safely =====
  function renderMarkdownHtml(text) {
    if (!text) return ''
    if (typeof ChatExporter !== 'undefined' && typeof ChatExporter.renderMarkdownWithMath === 'function') {
      return ChatExporter.renderMarkdownWithMath(text)
    }
    if (typeof marked !== 'undefined' && typeof marked.parse === 'function') {
      try {
        return marked.parse(text, { gfm: true, breaks: true })
      } catch {}
    }
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
  }

  function renderFallbackMath() {
    if (typeof renderMathInElement === 'function') {
      try {
        renderMathInElement(container, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '\\(', right: '\\)', display: false },
            { left: '$', right: '$', display: false }
          ],
          ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
          throwOnError: false
        })
      } catch (e) {
        console.warn('[MarkItDown] KaTeX auto-render error:', e)
      }
    }
  }

  // ===== Structured Block Renderers (Charts, Image Groups, Writing Blocks, Files, Shopping) =====
  function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function formatCompactNumber(val) {
    const abs = Math.abs(val)
    if (abs >= 1e9) return `${Number((val / 1e9).toFixed(1))}B`
    if (abs >= 1e6) return `${Number((val / 1e6).toFixed(1))}M`
    if (abs >= 1e3) return `${Number((val / 1e3).toFixed(1))}K`
    return String(Number(val.toFixed(2)))
  }

  function niceStep(range, ticks = 5) {
    if (!Number.isFinite(range) || range <= 0) return 1
    const rough = range / ticks
    const pow = 10 ** Math.floor(Math.log10(rough))
    const frac = rough / pow
    const nice = frac <= 1.5 ? 1 : frac <= 3 ? 2 : frac <= 7 ? 5 : 10
    return nice * pow
  }

  function createSvgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v))
    }
    if (text !== null) el.textContent = String(text)
    return el
  }

  function buildChartElement(chart) {
    if (!chart || !Array.isArray(chart.series) || chart.series.length === 0) return null

    const card = document.createElement('section')
    card.className = 'chart-card'

    if (chart.title || chart.description) {
      const head = document.createElement('div')
      head.className = 'chart-card-header'
      if (chart.title) {
        const title = document.createElement('div')
        title.className = 'chart-card-title'
        title.textContent = chart.title
        head.appendChild(title)
      }
      if (chart.description) {
        const desc = document.createElement('div')
        desc.className = 'chart-card-desc'
        desc.textContent = chart.description
        head.appendChild(desc)
      }
      card.appendChild(head)
    }

    const W = 680
    const H = 280
    const pad = { left: 54, right: 18, top: 16, bottom: 38 }
    const svg = createSvgEl('svg', {
      class: 'chart-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': chart.title || 'Chart'
    })

    const labels = chart.xAxis?.data || []
    const allVals = chart.series.flatMap((s) => s.values || []).filter((v) => Number.isFinite(v))
    if (allVals.length === 0) return null

    if (chart.style === 'pie') {
      const s = chart.series[0]
      const total = s.values.reduce((a, b) => a + Math.max(0, b), 0) || 1
      const cx = W / 2
      const cy = H / 2
      const r = Math.min(H / 2 - 18, 110)
      let angle = -Math.PI / 2

      s.values.forEach((val, i) => {
        const frac = Math.max(0, val) / total
        const sweep = frac * Math.PI * 2
        const color = CHART_COLORS[i % CHART_COLORS.length]
        if (frac >= 0.9999) {
          svg.appendChild(createSvgEl('circle', { cx, cy, r, fill: color, stroke: '#fff', 'stroke-width': 2 }))
        } else if (frac > 0) {
          const x1 = cx + r * Math.cos(angle)
          const y1 = cy + r * Math.sin(angle)
          const x2 = cx + r * Math.cos(angle + sweep)
          const y2 = cy + r * Math.sin(angle + sweep)
          const largeArc = sweep > Math.PI ? 1 : 0
          svg.appendChild(createSvgEl('path', {
            d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
            fill: color,
            stroke: '#fff',
            'stroke-width': 2
          }))
          if (frac >= 0.06) {
            const mid = angle + sweep / 2
            svg.appendChild(createSvgEl('text', {
              x: cx + r * 0.64 * Math.cos(mid),
              y: cy + r * 0.64 * Math.sin(mid) + 4,
              'text-anchor': 'middle',
              fill: '#ffffff',
              'font-size': 12,
              'font-weight': 700
            }, `${Number((frac * 100).toFixed(1))}%`))
          }
        }
        angle += sweep
      })
    } else if (chart.style === 'scatter') {
      const allX = chart.series.flatMap((s) => s.xValues || []).filter((v) => Number.isFinite(v))
      const xMin = Math.min(...allX), xMax = Math.max(...allX)
      const yMinRaw = Math.min(...allVals), yMaxRaw = Math.max(...allVals)
      const yStep = niceStep((yMaxRaw - yMinRaw) || 1)
      const yMin = chart.yAxis?.min !== undefined && chart.yAxis.min <= yMinRaw ? chart.yAxis.min : Math.floor(yMinRaw / yStep) * yStep
      const yMax = Math.ceil((yMaxRaw + yStep * 0.2) / yStep) * yStep || yStep
      const xStep = niceStep((xMax - xMin) || 1)
      const xLo = Math.floor(xMin / xStep) * xStep
      const xHi = Math.ceil((xMax + xStep * 0.2) / xStep) * xStep || xStep
      const plotW = W - pad.left - pad.right
      const plotH = H - pad.top - pad.bottom
      const toX = (v) => pad.left + ((v - xLo) / (xHi - xLo || 1)) * plotW
      const toY = (v) => pad.top + ((yMax - v) / (yMax - yMin || 1)) * plotH

      const yCount = Math.max(1, Math.round((yMax - yMin) / yStep))
      for (let i = 0; i <= yCount; i++) {
        const val = yMin + yStep * i
        const y = toY(val)
        svg.appendChild(createSvgEl('line', { x1: pad.left, x2: W - pad.right, y1: y, y2: y, stroke: '#e2e8f0', 'stroke-width': 1 }))
        svg.appendChild(createSvgEl('text', { x: pad.left - 8, y: y + 4, 'text-anchor': 'end', fill: '#64748b', 'font-size': 11 }, `${chart.series[0]?.prefix || ''}${formatCompactNumber(val)}${chart.series[0]?.suffix || ''}`))
      }
      const xCount = Math.max(1, Math.round((xHi - xLo) / xStep))
      for (let i = 0; i <= xCount; i++) {
        const val = xLo + xStep * i
        svg.appendChild(createSvgEl('text', { x: toX(val), y: H - pad.bottom + 18, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 11 }, formatCompactNumber(val)))
      }
      chart.series.forEach((s, si) => {
        const color = CHART_COLORS[si % CHART_COLORS.length]
        s.values.forEach((v, i) => {
          const xv = s.xValues?.[i]
          if (Number.isFinite(xv) && Number.isFinite(v)) {
            svg.appendChild(createSvgEl('circle', { cx: toX(xv), cy: toY(v), r: 4.5, fill: color, 'fill-opacity': 0.85 }))
          }
        })
      })
    } else {
      const isBar = chart.style === 'bar'
      const rawMin = Math.min(...allVals)
      const rawMax = Math.max(...allVals)
      const span = rawMax - rawMin
      const padSpan = span === 0 ? Math.max(Math.abs(rawMax) * 0.1, 1) : span * 0.05
      const yMinBase = chart.yAxis?.min !== undefined && chart.yAxis.min <= rawMin
        ? chart.yAxis.min
        : (isBar && rawMin >= 0 ? 0 : rawMin - padSpan)
      const yMaxBase = isBar && rawMax <= 0 ? 0 : rawMax + padSpan
      const step = niceStep(yMaxBase - yMinBase)
      const yMin = Math.floor(yMinBase / step) * step
      const yMax = Math.ceil(yMaxBase / step) * step || step
      const ySpan = yMax - yMin || step
      const tickCount = Math.max(1, Math.round(ySpan / step))

      const plotW = W - pad.left - pad.right
      const plotH = H - pad.top - pad.bottom
      const count = Math.max(labels.length, ...chart.series.map((s) => s.values.length))
      const toX = (idx) => pad.left + (isBar ? ((idx + 0.5) / count) * plotW : (count <= 1 ? plotW / 2 : (idx / (count - 1)) * plotW))
      const toY = (val) => pad.top + ((yMax - val) / ySpan) * plotH
      const baseY = toY(yMin <= 0 && yMax >= 0 ? 0 : yMin)

      for (let i = 0; i <= tickCount; i++) {
        const val = yMin + step * i
        const y = toY(val)
        svg.appendChild(createSvgEl('line', { x1: pad.left, x2: W - pad.right, y1: y, y2: y, stroke: '#e2e8f0', 'stroke-width': 1 }))
        svg.appendChild(createSvgEl('text', { x: pad.left - 8, y: y + 4, 'text-anchor': 'end', fill: '#64748b', 'font-size': 11 }, `${chart.series[0]?.prefix || ''}${formatCompactNumber(val)}${chart.series[0]?.suffix || ''}`))
      }

      const labelEvery = Math.max(1, Math.ceil(count / 7))
      labels.forEach((lbl, idx) => {
        if (idx % labelEvery !== 0 && idx !== labels.length - 1) return
        const shortLbl = lbl.length > 14 ? `${lbl.slice(0, 13)}…` : lbl
        svg.appendChild(createSvgEl('text', { x: toX(idx), y: H - 10, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 11 }, shortLbl))
      })

      if (isBar) {
        const groupW = Math.min(54, (plotW / Math.max(1, count)) * 0.72)
        const barW = Math.max(3, groupW / chart.series.length)
        chart.series.forEach((s, si) => {
          const color = CHART_COLORS[si % CHART_COLORS.length]
          s.values.forEach((v, idx) => {
            const x = toX(idx) - groupW / 2 + si * barW
            const y = toY(v)
            svg.appendChild(createSvgEl('rect', {
              x,
              y: Math.min(y, baseY),
              width: Math.max(2, barW - 2),
              height: Math.max(1, Math.abs(baseY - y)),
              rx: 2,
              fill: color
            }))
          })
        })
      } else {
        chart.series.forEach((s, si) => {
          const color = CHART_COLORS[si % CHART_COLORS.length]
          const pts = s.values.map((v, idx) => `${toX(idx)},${toY(v)}`).join(' ')
          svg.appendChild(createSvgEl('polyline', {
            points: pts,
            fill: 'none',
            stroke: color,
            'stroke-width': 2.2,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round'
          }))
          s.values.forEach((v, idx) => {
            svg.appendChild(createSvgEl('circle', { cx: toX(idx), cy: toY(v), r: 3.5, fill: color }))
          })
        })
      }
    }

    card.appendChild(svg)

    // Legend
    const legend = document.createElement('div')
    legend.className = 'chart-legend'
    if (chart.style === 'pie') {
      const s = chart.series[0]
      s.values.forEach((v, i) => {
        const item = document.createElement('span')
        item.className = 'chart-legend-item'
        const dot = document.createElement('span')
        dot.className = 'chart-legend-dot'
        dot.style.backgroundColor = CHART_COLORS[i % CHART_COLORS.length]
        const text = document.createElement('span')
        text.textContent = `${labels[i] || i + 1}: ${s.prefix || ''}${v}${s.suffix || ''}`
        item.appendChild(dot)
        item.appendChild(text)
        legend.appendChild(item)
      })
    } else {
      chart.series.forEach((s, i) => {
        const item = document.createElement('span')
        item.className = 'chart-legend-item'
        const dot = document.createElement('span')
        dot.className = 'chart-legend-dot'
        dot.style.backgroundColor = CHART_COLORS[i % CHART_COLORS.length]
        const text = document.createElement('span')
        text.textContent = s.name
        item.appendChild(dot)
        item.appendChild(text)
        legend.appendChild(item)
      })
    }
    card.appendChild(legend)

    if (chart.footer) {
      const foot = document.createElement('div')
      foot.className = 'chart-card-footer'
      foot.textContent = chart.footer
      card.appendChild(foot)
    }

    return card
  }

  function buildImageGroupElement(imageGroup) {
    if (!imageGroup || !Array.isArray(imageGroup.images) || imageGroup.images.length === 0) return null
    const grid = document.createElement('div')
    const cols = Math.min(3, Math.max(1, imageGroup.columns || imageGroup.images.length))
    grid.className = `image-group-grid cols-${cols}`

    for (const item of imageGroup.images) {
      const fig = document.createElement('figure')
      fig.className = 'image-group-item'

      const frame = document.createElement('div')
      frame.className = 'image-group-frame'
      const img = document.createElement('img')
      img.alt = item.title || 'Image'
      if (Number.isFinite(item.cropCenterX) && Number.isFinite(item.cropCenterY)) {
        img.style.objectPosition = `${Math.round(item.cropCenterX * 100)}% ${Math.round(item.cropCenterY * 100)}%`
      }
      const primary = item.imageUrl || item.thumbnailUrl
      const fallback = item.thumbnailUrl && item.thumbnailUrl !== primary ? item.thumbnailUrl : null
      attachImageWithFallback(img, primary, fallback)
      frame.appendChild(img)
      fig.appendChild(frame)

      if (item.title || item.linkUrl) {
        const cap = document.createElement('figcaption')
        cap.className = 'image-group-caption'
        const label = item.title || (() => {
          try { return new URL(item.linkUrl).hostname.replace(/^www\./, '') } catch { return '' }
        })()
        if (item.linkUrl && /^https?:\/\//i.test(item.linkUrl)) {
          const a = document.createElement('a')
          a.href = item.linkUrl
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
          a.textContent = label
          cap.appendChild(a)
        } else {
          cap.textContent = label
        }
        fig.appendChild(cap)
      }

      grid.appendChild(fig)
    }

    return grid
  }

  function buildWritingBlockElement(block) {
    const section = document.createElement('section')
    section.className = 'writing-block-card'

    const variant = String(block.writingBlock?.variant || 'document')
      .replace(/_/g, ' ')
      .toUpperCase()

    const header = document.createElement('div')
    header.className = 'writing-block-header'
    const badge = document.createElement('span')
    badge.className = 'writing-block-badge'
    badge.textContent = variant
    header.appendChild(badge)

    if (block.title) {
      const title = document.createElement('span')
      title.className = 'writing-block-title'
      title.textContent = block.title
      header.appendChild(title)
    }
    section.appendChild(header)

    if (block.content && block.content.trim()) {
      const body = document.createElement('div')
      body.className = 'writing-block-body turn-preview'
      body.innerHTML = renderMarkdownHtml(block.content)
      section.appendChild(body)
    }

    return section
  }

  function buildShoppingCardElement(sc) {
    if (!sc) return null
    const card = document.createElement('a')
    card.className = 'shopping-card'
    if (sc.url && /^https?:\/\//i.test(sc.url)) {
      card.href = sc.url
      card.target = '_blank'
      card.rel = 'noopener noreferrer'
    }

    const imgUrl = sc.image || sc.images?.[0]
    if (imgUrl) {
      const thumbWrap = document.createElement('div')
      thumbWrap.className = 'shopping-card-thumb'
      const img = document.createElement('img')
      img.alt = sc.title || 'Product'
      attachImageWithFallback(img, imgUrl)
      thumbWrap.appendChild(img)
      card.appendChild(thumbWrap)
    }

    const info = document.createElement('div')
    info.className = 'shopping-card-info'

    const title = document.createElement('div')
    title.className = 'shopping-card-title'
    title.textContent = sc.title || ''
    info.appendChild(title)

    if (sc.price) {
      const price = document.createElement('div')
      price.className = 'shopping-card-price'
      price.textContent = sc.price
      info.appendChild(price)
    }

    const metaParts = []
    if (sc.merchant) metaParts.push(sc.merchant)
    if (sc.rating) metaParts.push(`★ ${sc.rating}${sc.reviewCount ? ` (${sc.reviewCount})` : ''}`)
    if (metaParts.length > 0) {
      const meta = document.createElement('div')
      meta.className = 'shopping-card-meta'
      meta.textContent = metaParts.join(' · ')
      info.appendChild(meta)
    }

    card.appendChild(info)
    return card
  }

  function buildDeliveredFilesElement(delivered) {
    if (!delivered || !Array.isArray(delivered.files) || delivered.files.length === 0) return null
    const section = document.createElement('section')
    section.className = 'delivered-files-card'

    const header = document.createElement('div')
    header.className = 'delivered-files-header'
    header.textContent = `Generated Files (${delivered.files.length})`
    section.appendChild(header)

    const list = document.createElement('ul')
    list.className = 'delivered-files-list'
    for (const f of delivered.files) {
      const li = document.createElement('li')
      li.className = 'delivered-files-row'

      const nameEl = document.createElement('span')
      nameEl.className = 'delivered-file-name'
      nameEl.textContent = f.name || 'File'

      const ext = (f.name || '').includes('.') ? (f.name.split('.').pop() || '').toUpperCase() : 'FILE'
      const metaEl = document.createElement('span')
      metaEl.className = 'delivered-file-meta'
      metaEl.textContent = [f.folder, ext].filter(Boolean).join(' · ')

      li.appendChild(nameEl)
      li.appendChild(metaEl)
      list.appendChild(li)
    }
    section.appendChild(list)
    return section
  }

  function buildAttachmentElement(att) {
    if (!att) return null
    if (att.mime_type?.startsWith('image/') && att.url) {
      const fig = document.createElement('figure')
      fig.className = 'turn-content-image attachment-image'
      const img = document.createElement('img')
      img.className = 'turn-thumb'
      img.alt = att.name || 'Attached image'
      attachImageWithFallback(img, att.url)
      fig.appendChild(img)
      return fig
    }

    const pill = document.createElement('div')
    pill.className = 'attachment-file-card'
    const icon = document.createElement('span')
    icon.className = 'attachment-file-badge'
    const ext = (att.name || '').includes('.') ? (att.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 6) : 'FILE'
    icon.textContent = ext

    const info = document.createElement('div')
    info.className = 'attachment-file-info'
    const name = document.createElement('div')
    name.className = 'attachment-file-name'
    name.textContent = att.name || 'Attachment'
    info.appendChild(name)

    const sizeStr = formatFileSize(att.size)
    if (sizeStr) {
      const sz = document.createElement('div')
      sz.className = 'attachment-file-size'
      sz.textContent = sizeStr
      info.appendChild(sz)
    }

    pill.appendChild(icon)
    pill.appendChild(info)
    return pill
  }

  function buildThinkingElement(content) {
    const details = document.createElement('details')
    details.className = 'thinking-block'
    details.open = true

    const summary = document.createElement('summary')
    summary.className = 'thinking-summary'
    summary.textContent = 'Reasoning / Thought Process'
    details.appendChild(summary)

    const inner = document.createElement('div')
    inner.className = 'thinking-body turn-preview'
    inner.innerHTML = renderMarkdownHtml(content)
    details.appendChild(inner)
    return details
  }

  // ===== Render Cards =====
  function renderCards() {
    const existingCards = container.querySelectorAll('.turn-card')
    existingCards.forEach((c) => c.remove())

    allMessages.forEach((msg, idx) => {
      const card = buildTurnCard(msg, idx)
      container.appendChild(card)
    })
  }

  function buildTurnCard(msg, idx) {
    const isSelected = selectedIndices.has(idx)
    const isUser = msg.role === 'user'

    const card = document.createElement('div')
    card.className = `turn-card ${isSelected ? 'selected' : 'deselected'} ${isUser ? 'role-user' : 'role-assistant'}`
    card.dataset.index = idx

    // Checkbox
    const checkWrap = document.createElement('div')
    checkWrap.className = 'turn-checkbox-wrap'
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.className = 'turn-checkbox'
    checkbox.checked = isSelected
    checkbox.dataset.index = idx
    checkbox.addEventListener('click', (e) => e.stopPropagation())
    checkbox.addEventListener('change', (e) => {
      e.stopPropagation()
      toggleSelection(idx)
    })
    checkWrap.appendChild(checkbox)

    // Body
    const body = document.createElement('div')
    body.className = 'turn-body'

    // Meta row
    const metaRow = document.createElement('div')
    metaRow.className = 'turn-meta'

    const roleLabel = document.createElement('span')
    roleLabel.className = `turn-role ${isUser ? 'user' : 'assistant'}`

    if (isUser) {
      roleLabel.textContent = '👤 You Asked'
    } else {
      const platformName = metadata.platform || 'Assistant'
      const iconUrl = ChatExporter.getPlatformIcon(platformName)

      const img = document.createElement('img')
      img.src = iconUrl
      img.className = 'platform-icon-img turn-icon'
      img.alt = platformName
      img.width = 18
      img.height = 18

      const textSpan = document.createElement('span')
      const modelSlug = msg.metadata?.model ? ` · ${msg.metadata.model}` : ''
      textSpan.textContent = `${platformName}${modelSlug}`

      roleLabel.appendChild(img)
      roleLabel.appendChild(textSpan)
    }

    const timestamp = document.createElement('span')
    timestamp.className = 'turn-timestamp'
    timestamp.textContent = msg.timestamp || ''

    metaRow.appendChild(roleLabel)
    metaRow.appendChild(timestamp)
    body.appendChild(metaRow)

    // Render ordered structured `contents` blocks when present (e.g. ChatGPT Engine v2)
    if (Array.isArray(msg.contents) && msg.contents.length > 0) {
      const blocksWrap = document.createElement('div')
      blocksWrap.className = 'turn-blocks'
      const renderedImgUrls = new Set()

      for (const blk of msg.contents) {
        if (!blk) continue

        if (blk.type === 'thinking' && blk.content?.trim()) {
          blocksWrap.appendChild(buildThinkingElement(blk.content))
        } else if ((blk.type === 'text' || blk.type === 'markdown') && blk.content?.trim()) {
          const div = document.createElement('div')
          div.className = 'turn-preview'
          div.innerHTML = renderMarkdownHtml(blk.content)
          // Attach SW recovery to any inline markdown images
          div.querySelectorAll('img').forEach((inlineImg) => {
            const src = inlineImg.getAttribute('src') || ''
            if (src) {
              renderedImgUrls.add(src)
              attachImageWithFallback(inlineImg, src)
            }
          })
          blocksWrap.appendChild(div)
        } else if (blk.type === 'image' && blk.imageUrl) {
          if (!renderedImgUrls.has(blk.imageUrl)) {
            renderedImgUrls.add(blk.imageUrl)
            const fig = document.createElement('figure')
            fig.className = 'turn-content-image'
            const img = document.createElement('img')
            img.className = 'turn-thumb'
            img.alt = blk.title || 'Conversation image'
            attachImageWithFallback(img, blk.imageUrl)
            fig.appendChild(img)
            blocksWrap.appendChild(fig)
          }
        } else if (blk.type === 'image_group' && blk.imageGroup) {
          const groupEl = buildImageGroupElement(blk.imageGroup)
          if (groupEl) {
            (blk.imageGroup.images || []).forEach((g) => {
              if (g.imageUrl) renderedImgUrls.add(g.imageUrl)
              if (g.thumbnailUrl) renderedImgUrls.add(g.thumbnailUrl)
            })
            blocksWrap.appendChild(groupEl)
          }
        } else if (blk.type === 'writing_block') {
          blocksWrap.appendChild(buildWritingBlockElement(blk))
        } else if (blk.type === 'chart' && blk.chart) {
          const chartEl = buildChartElement(blk.chart)
          if (chartEl) blocksWrap.appendChild(chartEl)
        } else if (blk.type === 'shopping_card' && blk.shoppingCard) {
          const scEl = buildShoppingCardElement(blk.shoppingCard)
          if (scEl) blocksWrap.appendChild(scEl)
        } else if (blk.type === 'delivered_files' && blk.deliveredFiles) {
          const dfEl = buildDeliveredFilesElement(blk.deliveredFiles)
          if (dfEl) blocksWrap.appendChild(dfEl)
        } else if (blk.type === 'attachment' && blk.attachment) {
          if (blk.attachment.url) renderedImgUrls.add(blk.attachment.url)
          const attEl = buildAttachmentElement(blk.attachment)
          if (attEl) blocksWrap.appendChild(attEl)
        }
      }

      body.appendChild(blocksWrap)
    } else {
      // Standard rendering path (Claude, Gemini, DeepSeek, Grok, DOM fallback)
      const preview = document.createElement('div')
      preview.className = 'turn-preview'
      preview.innerHTML = renderMarkdownHtml(msg.content || '')

      const inlineImgUrls = new Set()
      preview.querySelectorAll('img').forEach((inlineImg) => {
        const src = inlineImg.getAttribute('src') || ''
        if (src) {
          inlineImgUrls.add(src)
          attachImageWithFallback(inlineImg, src)
        }
      })

      body.appendChild(preview)

      const imageSrcs = collectImageSrcs(msg).filter((src) => !inlineImgUrls.has(src))
      if (imageSrcs.length > 0) {
        const thumbContainer = document.createElement('div')
        thumbContainer.className = 'turn-images'
        imageSrcs.forEach((src) => {
          const fig = document.createElement('figure')
          fig.className = 'turn-content-image'
          const thumb = document.createElement('img')
          thumb.className = 'turn-thumb'
          thumb.alt = 'Attached image'
          attachImageWithFallback(thumb, src)
          fig.appendChild(thumb)
          thumbContainer.appendChild(fig)
        })
        body.appendChild(thumbContainer)
      }
    }

    // Index badge
    const indexBadge = document.createElement('span')
    indexBadge.className = 'turn-index'
    indexBadge.textContent = `#${idx + 1}`

    card.appendChild(checkWrap)
    card.appendChild(body)
    card.appendChild(indexBadge)

    // Clicking the card toggles selection (ignoring links, details toggles, and checkboxes)
    card.addEventListener('click', (e) => {
      if (e.target.closest('a, summary, details, input, button')) return
      toggleSelection(idx)
    })

    return card
  }

  // ===== Selection Logic =====
  function toggleSelection(idx) {
    const numIdx = Number(idx)
    if (selectedIndices.has(numIdx)) {
      selectedIndices.delete(numIdx)
    } else {
      selectedIndices.add(numIdx)
    }
    updateCardState(numIdx)
    updateUI()
  }

  function handleSelectAll() {
    if (selectAllCheckbox.checked) {
      allMessages.forEach((_, i) => selectedIndices.add(Number(i)))
    } else {
      selectedIndices.clear()
    }
    allMessages.forEach((_, i) => updateCardState(Number(i)))
    updateUI()
  }

  function updateCardState(idx) {
    const numIdx = Number(idx)
    const card = container.querySelector(`.turn-card[data-index="${numIdx}"]`)
    if (!card) return
    const checkbox = card.querySelector('.turn-checkbox')
    const isSelected = selectedIndices.has(numIdx)

    checkbox.checked = isSelected
    card.classList.toggle('selected', isSelected)
    card.classList.toggle('deselected', !isSelected)
  }

  function updateUI() {
    const total = allMessages.length
    const selected = selectedIndices.size

    itemCount.textContent = `${selected}/${total} Items`
    selectAllCheckbox.checked = selected === total
    selectAllCheckbox.indeterminate = selected > 0 && selected < total

    const hasSelection = selected > 0
    exportMdBtn.disabled = !hasSelection
    if (exportDocxBtn) exportDocxBtn.disabled = !hasSelection
    if (exportPngBtn) exportPngBtn.disabled = !hasSelection
    exportPdfBtn.disabled = !hasSelection
  }

  // ===== Export =====
  async function handleExport(format) {
    const selectedMessages = allMessages.filter((_, i) => selectedIndices.has(Number(i)))

    if (selectedMessages.length === 0) {
      showToast('No messages selected', 'error')
      return
    }

    const exportMetadata = {
      ...metadata,
      exportedAt: new Date().toISOString()
    }

    try {
      if (format === 'markdown') {
        const imageMode = imageModeSelect ? imageModeSelect.value : 'url'
        await ChatExporter.exportToMarkdown(selectedMessages, exportMetadata, { imageMode })
        showToast(`Exported ${selectedMessages.length} messages as Markdown`)
      } else if (format === 'docx') {
        await ChatExporter.exportToWord(selectedMessages, exportMetadata)
        showToast('Word document (.docx) exported')
      } else if (format === 'png') {
        await ChatExporter.exportToImage(selectedMessages, exportMetadata)
        showToast('Retina PNG snapshot exported')
      } else if (format === 'pdf') {
        await prepareForPrint()
        window.print()
        showToast('PDF print dialog opened')
      }
    } catch (err) {
      console.error('[MarkItDown] Export error:', err)
      showToast('Export failed: ' + (err.message || 'Unknown error'), 'error')
    }
  }

  // ===== Font Size =====
  function handleFontSizeChange() {
    const size = fontSizeSelect.value
    document.body.classList.remove('font-small', 'font-medium', 'font-large')
    if (size !== 'medium') {
      document.body.classList.add(`font-${size}`)
    }
  }

  // ===== Image Extraction (Legacy / Fallback turns) =====
  function collectImageSrcs(msg) {
    const srcs = []
    const seen = new Set()

    function addSrc(src) {
      if (!src || seen.has(src)) return
      if (src.startsWith('data:image/svg')) return
      if (src.startsWith('blob:')) return
      if (src.length < 10) return
      seen.add(src)
      srcs.push(src)
    }

    if (msg.images && Array.isArray(msg.images)) {
      msg.images.forEach(addSrc)
    }

    if (srcs.length === 0 && msg.htmlContent) {
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = msg.htmlContent
      tempDiv.querySelectorAll('img').forEach((img) => {
        addSrc(img.getAttribute('src'))
        addSrc(img.getAttribute('data-src'))
        addSrc(img.getAttribute('data-original'))
        const srcset = img.getAttribute('srcset')
        if (srcset) {
          const firstEntry = srcset.split(',')[0].trim().split(/\s+/)[0]
          addSrc(firstEntry)
        }
      })
    }

    return srcs
  }

  // ===== Empty State =====
  function showEmpty() {
    allMessages = []
    selectedIndices.clear()
    renderCards()
    emptyState.style.display = ''
    chatTitle.textContent = 'No Data'
    exportMdBtn.disabled = true
    if (exportDocxBtn) exportDocxBtn.disabled = true
    if (exportPngBtn) exportPngBtn.disabled = true
    exportPdfBtn.disabled = true
  }

  // ===== Toast =====
  function showToast(message, type = 'success') {
    const existing = document.querySelector('.preview-toast')
    if (existing) existing.remove()

    const toast = document.createElement('div')
    toast.className = `preview-toast ${type}`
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
