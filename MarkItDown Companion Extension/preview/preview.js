/**
 * MarkItDown Companion — Custom Export Preview
 * Reads scraped messages from chrome.storage, renders selectable cards with KaTeX math,
 * and exports only the user-selected subset as Markdown, Word (.docx), Retina PNG, or Vector PDF.
 */

/* global chrome, ChatExporter, marked, renderMathInElement */

;(function () {
  'use strict'

  const STORAGE_KEY = 'markitdown_custom_export'

  let allMessages = []
  let metadata = {}
  let selectedIndices = new Set()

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

  // ===== Init =====
  function init() {
    // Bind events
    selectAllCheckbox.addEventListener('change', handleSelectAll)
    exportMdBtn.addEventListener('click', () => handleExport('markdown'))
    if (exportDocxBtn) exportDocxBtn.addEventListener('click', () => handleExport('docx'))
    if (exportPngBtn) exportPngBtn.addEventListener('click', () => handleExport('png'))
    exportPdfBtn.addEventListener('click', () => handleExport('pdf'))
    fontSizeSelect.addEventListener('change', handleFontSizeChange)

    // Listen for storage updates to dynamically refresh content
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[STORAGE_KEY]) {
        loadData()
      }
    })

    // Initial data load
    loadData()
  }

  function loadData() {
    chrome.storage.local.get({ [STORAGE_KEY]: null }, (data) => {
      const payload = data[STORAGE_KEY]
      if (!payload || !payload.messages || payload.messages.length === 0) {
        showEmpty()
        return
      }

      // Hide empty state if previously shown
      emptyState.style.display = 'none'

      allMessages = (typeof ChatExporter !== 'undefined' && typeof ChatExporter.consolidateTurns === 'function')
        ? ChatExporter.consolidateTurns(payload.messages)
        : payload.messages
      metadata = payload.metadata || {}

      // Set page title and platform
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

      // Reset and select all by default
      selectedIndices.clear()
      allMessages.forEach((_, i) => selectedIndices.add(i))

      renderCards()
      renderMathFormulas()
      updateUI()

      // If autoPrint was requested (e.g. from 1-click Vector PDF export), trigger print dialog after all images load
      if (metadata.autoPrint) {
        awaitImagesLoaded(container).then(() => {
          setTimeout(() => {
            window.print()
          }, 300)
        })
      }
    })
  }

  // ===== Image Preloading Helper =====
  async function awaitImagesLoaded(rootEl) {
    const imgs = Array.from((rootEl || document).querySelectorAll('img'))
    if (imgs.length === 0) return
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalHeight !== 0) return Promise.resolve()
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true })
          img.addEventListener('error', resolve, { once: true })
        })
      })
    )
  }

  // ===== Render Cards =====
  function renderCards() {
    // Remove existing cards (keep empty-state node)
    const existingCards = container.querySelectorAll('.turn-card')
    existingCards.forEach((c) => c.remove())

    allMessages.forEach((msg, idx) => {
      const card = buildTurnCard(msg, idx)
      container.appendChild(card)
    })
  }

  function renderMathFormulas() {
    if (typeof renderMathInElement === 'function') {
      try {
        renderMathInElement(container, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        })
      } catch (e) {
        console.warn('[MarkItDown] KaTeX auto-render error:', e)
      }
    }
  }

  function buildTurnCard(msg, idx) {
    const isSelected = selectedIndices.has(idx)
    const isUser = msg.role === 'user'

    const card = document.createElement('div')
    card.className = `turn-card ${isSelected ? 'selected' : 'deselected'}`
    card.dataset.index = idx

    // Checkbox
    const checkWrap = document.createElement('div')
    checkWrap.className = 'turn-checkbox-wrap'
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.className = 'turn-checkbox'
    checkbox.checked = isSelected
    checkbox.dataset.index = idx
    checkbox.addEventListener('click', (e) => {
      e.stopPropagation()
    })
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
      img.style.width = '18px'
      img.style.height = '18px'
      img.style.minWidth = '18px'
      img.style.maxWidth = '18px'
      img.style.minHeight = '18px'
      img.style.maxHeight = '18px'
      img.style.objectFit = 'contain'
      img.style.display = 'inline-block'
      
      const textSpan = document.createElement('span')
      textSpan.textContent = platformName
      
      roleLabel.appendChild(img)
      roleLabel.appendChild(textSpan)
    }

    const timestamp = document.createElement('span')
    timestamp.className = 'turn-timestamp'
    timestamp.textContent = msg.timestamp || ''

    metaRow.appendChild(roleLabel)
    metaRow.appendChild(timestamp)

    // Content preview
    const preview = document.createElement('div')
    preview.className = 'turn-preview'
    if (typeof marked !== 'undefined' && typeof marked.parse === 'function') {
      try {
        preview.innerHTML = marked.parse(msg.content || '', { gfm: true, breaks: true })
      } catch {
        preview.textContent = msg.content || ''
      }
    } else {
      preview.textContent = msg.content || ''
    }

    body.appendChild(metaRow)
    body.appendChild(preview)

    // Image thumbnails
    const imageSrcs = collectImageSrcs(msg)
    if (imageSrcs.length > 0) {
      const thumbContainer = document.createElement('div')
      thumbContainer.className = 'turn-images'
      imageSrcs.forEach((src) => {
        const thumb = document.createElement('img')
        thumb.className = 'turn-thumb'
        thumb.src = src
        thumb.alt = 'Attached image'
        thumb.onerror = function () { this.style.display = 'none' }
        thumbContainer.appendChild(thumb)
      })
      body.appendChild(thumbContainer)
    }

    // Index badge
    const indexBadge = document.createElement('span')
    indexBadge.className = 'turn-index'
    indexBadge.textContent = `#${idx + 1}`

    card.appendChild(checkWrap)
    card.appendChild(body)
    card.appendChild(indexBadge)

    // Clicking the card toggles checkbox
    card.addEventListener('click', (e) => {
      if (e.target === checkbox) return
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
    // Update all card visuals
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

    // Update count
    itemCount.textContent = `${selected}/${total} Items`

    // Update select-all state
    selectAllCheckbox.checked = selected === total
    selectAllCheckbox.indeterminate = selected > 0 && selected < total

    // Enable/disable export buttons
    const hasSelection = selected > 0
    exportMdBtn.disabled = !hasSelection
    if (exportDocxBtn) exportDocxBtn.disabled = !hasSelection
    if (exportPngBtn) exportPngBtn.disabled = !hasSelection
    exportPdfBtn.disabled = !hasSelection
  }

  // ===== Export =====
  async function handleExport(format) {
    const selectedMessages = allMessages.filter((_, i) => {
      return selectedIndices.has(Number(i))
    })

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
        // Direct offline vector print via browser print engine after images finish loading
        await awaitImagesLoaded(container)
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

  // ===== Image Extraction =====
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
      const imgs = tempDiv.querySelectorAll('img')
      imgs.forEach((img) => {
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
