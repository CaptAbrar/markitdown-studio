/**
 * MarkItDown Companion — Popup Controller
 * Manages tab navigation, file list, token monitor display, and export actions.
 */

/* global chrome */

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

  // ===== Tab Navigation =====
  const tabBtns = document.querySelectorAll('.tab-btn')
  const tabContents = document.querySelectorAll('.tab-content')

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab

      tabBtns.forEach((b) => b.classList.remove('active'))
      tabContents.forEach((c) => c.classList.remove('active'))

      btn.classList.add('active')
      document.getElementById(`tab-${tabId}`).classList.add('active')
    })
  })

  // ===== Files Tab =====
  const filesEmpty = document.getElementById('files-empty')
  const filesList = document.getElementById('files-list')

  function renderFiles() {
    chrome.storage.local.get({ savedFiles: [] }, (data) => {
      let files = data.savedFiles || []

      // Filter out files older than 7 days (silent background cleanup)
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
      const activeFiles = files.filter((f) => {
        const savedTime = f.savedAt ? new Date(f.savedAt).getTime() : 0
        return savedTime > sevenDaysAgo
      })

      // If any files were cleaned up, update storage silently
      if (activeFiles.length !== files.length) {
        chrome.storage.local.set({ savedFiles: activeFiles })
        files = activeFiles
      }

      if (files.length === 0) {
        filesEmpty.style.display = ''
        filesList.style.display = 'none'
        return
      }

      filesEmpty.style.display = 'none'
      filesList.style.display = ''

      filesList.replaceChildren();
      files.forEach((f, idx) => {
        const card = createSafeElement('div', { class: 'file-card', 'data-index': idx }, [
          createSafeElement('span', { class: 'material-symbols-outlined', style: 'font-size:20px;color:#000;flex-shrink:0;' }, ['description']),
          createSafeElement('div', { class: 'file-info' }, [
            createSafeElement('div', { class: 'file-name', title: f.fileName }, [f.fileName]),
            createSafeElement('div', { class: 'file-meta' }, [`${formatSize(f.fileSize || 0)} · ${formatDate(f.savedAt)}`])
          ]),
          createSafeElement('div', { class: 'file-actions' }, [
            createSafeElement('button', { class: 'file-action-btn', 'data-action': 'paste', 'data-index': idx, title: 'Paste into active chat' }, [
              createSafeElement('span', { class: 'material-symbols-outlined' }, ['content_paste'])
            ]),
            createSafeElement('button', { class: 'file-action-btn', 'data-action': 'download', 'data-index': idx, title: 'Download' }, [
              createSafeElement('span', { class: 'material-symbols-outlined' }, ['download'])
            ]),
            createSafeElement('button', { class: 'file-action-btn', 'data-action': 'delete', 'data-index': idx, title: 'Delete' }, [
              createSafeElement('span', { class: 'material-symbols-outlined' }, ['delete'])
            ])
          ])
        ]);
        filesList.appendChild(card);
      });

      // Bind file action buttons
      filesList.querySelectorAll('.file-action-btn').forEach((btn) => {
        btn.addEventListener('click', handleFileAction)
      })
    })
  }

  function handleFileAction(e) {
    const btn = e.currentTarget
    const action = btn.dataset.action
    const idx = parseInt(btn.dataset.index, 10)

    chrome.storage.local.get({ savedFiles: [] }, (data) => {
      const files = data.savedFiles || []
      const file = files[idx]
      if (!file) return

      switch (action) {
        case 'paste':
          // Send to active tab's content script
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
              chrome.tabs.sendMessage(tabs[0].id, {
                type: 'INJECT_MARKDOWN',
                payload: file.markdown,
              }, () => {
                if (chrome.runtime.lastError) {
                  console.warn('Injection failed - content script not loaded:', chrome.runtime.lastError.message)
                }
              })
            }
          })
          break

        case 'download':
          downloadFile(file.markdown, file.fileName.replace(/\.[^.]+$/, '.md'))
          break

        case 'delete':
          files.splice(idx, 1)
          chrome.storage.local.set({ savedFiles: files }, renderFiles)
          break
      }
    })
  }

  // ===== Token Monitor Tab =====
  function updateMonitorUI() {
    chrome.storage.local.get({ tokenUsage: {} }, (data) => {
      const usage = data.tokenUsage || {}

      // Claude (Redesigned Dual-Meters)
      if (usage.claude) {
        const c = usage.claude
        
        // Session Meter
        updateUsageBar(
          'claude-session-bar',
          'claude-session-pct',
          'claude-session-status',
          c.sessionPct || 0,
          c.sessionReset ? `RESETS IN ${fmtCountdown(Date.parse(c.sessionReset) - Date.now())}` : 'NO RESET TIMELINE'
        )

        // Weekly Meter
        updateUsageBar(
          'claude-weekly-bar',
          'claude-weekly-pct',
          'claude-weekly-status',
          c.weeklyPct || 0,
          c.weeklyReset ? `RESETS IN ${fmtCountdown(Date.parse(c.weeklyReset) - Date.now())}` : 'NO RESET TIMELINE'
        )

        // Ratio / Efficiency
        const ratioEl = document.getElementById('claude-ratio-val')
        if (ratioEl) {
          const eff = c.efficiency || '⚖ BALANCED'
          const cleanedEff = eff.replace('HEAVY', 'PEAK')
          ratioEl.textContent = cleanedEff
          if (cleanedEff.includes('PEAK')) {
            ratioEl.style.color = '#d32f2f'
          } else {
            ratioEl.style.color = '#000000'
          }
        }
      }

      // Gemini
      if (usage.gemini) {
        updateUsageBar(
          'gemini-usage-bar',
          'gemini-usage-pct',
          'gemini-usage-status',
          usage.gemini.percentage || 0,
          usage.gemini.statusText || 'ESTIMATED'
        )
      }

      // Threshold warning
      const claudeSessionPct = usage.claude?.sessionPct || 0
      const claudeWeeklyPct = usage.claude?.weeklyPct || 0
      const warningEl = document.getElementById('threshold-warning')

      if (claudeSessionPct >= 90 || claudeWeeklyPct >= 90) {
        warningEl.style.display = ''
      } else {
        warningEl.style.display = 'none'
      }
    })
  }

  function fmtCountdown(ms) {
    if (!ms || ms <= 0) return '0m'
    const totalMin = Math.round(ms / 60000)
    if (totalMin < 60) return `${totalMin}m`
    const h = Math.floor(totalMin / 60)
    const rm = totalMin % 60
    if (h < 24) return rm ? `${h}h ${rm}m` : `${h}h`
    const d = Math.floor(h / 24)
    const rh = h % 24
    return rh ? `${d}d ${rh}h` : `${d}d`
  }

  function updateUsageBar(barId, pctId, statusId, percentage, statusText) {
    const bar = document.getElementById(barId)
    const pctEl = document.getElementById(pctId)
    const statusEl = document.getElementById(statusId)

    if (!bar || !pctEl || !statusEl) return

    bar.style.width = Math.min(percentage, 100) + '%'
    bar.classList.remove('warning', 'critical')

    if (percentage >= 90) {
      bar.classList.add('critical')
    } else if (percentage >= 70) {
      bar.classList.add('warning')
    }

    pctEl.textContent = percentage.toFixed(1) + '%'
    statusEl.textContent = statusText
  }

  // Copy summary prompt
  document.getElementById('copy-summary-prompt-btn').addEventListener('click', () => {
    const context = document.getElementById('prompt-context-select').value
    chrome.runtime.sendMessage({ type: 'GET_SUMMARY_PROMPT', context }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('Could not connect to background worker:', chrome.runtime.lastError.message)
        return
      }
      if (response?.prompt) {
        navigator.clipboard.writeText(response.prompt).then(() => {
          const btn = document.getElementById('copy-summary-prompt-btn')
          const icon = btn.querySelector('.btn-icon')
          const textNode = Array.from(btn.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim().length > 0)
          
          const originalIcon = icon ? icon.textContent : 'content_copy'
          const originalText = textNode ? textNode.nodeValue : ' COPY SUMMARY PROMPT'
          
          if (icon) icon.textContent = 'check'
          if (textNode) textNode.nodeValue = ' COPIED!'
          
          setTimeout(() => {
            if (icon) icon.textContent = originalIcon
            if (textNode) textNode.nodeValue = originalText
          }, 2000)
        })
      }
    })
  })

  // ===== Export Tab =====
  function detectPlatform() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return
      const url = tabs[0].url || ''
      const platformEl = document.getElementById('detected-platform')

      if (url.includes('claude.ai') || url.includes('claude.nexustool.in')) {
        platformEl.textContent = 'CLAUDE — DETECTED'
      } else if (url.includes('chatgpt.com')) {
        platformEl.textContent = 'CHATGPT — DETECTED'
      } else if (url.includes('gemini.google.com')) {
        platformEl.textContent = 'GEMINI — DETECTED'
      } else if (url.includes('chat.deepseek.com')) {
        platformEl.textContent = 'DEEPSEEK — DETECTED'
      } else if (url.includes('grok.com')) {
        platformEl.textContent = 'GROK — DETECTED'
      } else {
        platformEl.textContent = 'NO AI PLATFORM DETECTED'
      }
    })
  }

  function exportWithPermissions(format) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      if (!tab) return

      const url = tab.url || ''
      let origin
      try {
        origin = new URL(url).origin + '/*'
      } catch {
        showExportStatus({ success: false, error: 'INVALID URL' })
        return
      }

      // Check if we already have permission for this origin
      chrome.permissions.contains({ origins: [origin] }, (hasPermission) => {
        if (!hasPermission) {
          // Request permission from the user dynamically
          chrome.permissions.request({ origins: [origin] }, (granted) => {
            if (granted) {
              executeExport(tab.id, format)
            } else {
              showExportStatus({ success: false, error: 'PERMISSION DENIED' })
            }
          })
        } else {
          executeExport(tab.id, format)
        }
      })
    })
  }

  function executeExport(tabId, format) {
    chrome.tabs.sendMessage(tabId, { type: 'EXPORT_CHAT', format: format }, (response) => {
      if (chrome.runtime.lastError) {
        showExportStatus({ success: false, error: 'REFRESH TAB FIRST' })
      } else {
        showExportStatus(response)
      }
    })
  }

  document.getElementById('export-md-btn').addEventListener('click', () => {
    exportWithPermissions('markdown')
  })

  const exportDocxBtn = document.getElementById('export-docx-btn')
  if (exportDocxBtn) {
    exportDocxBtn.addEventListener('click', () => {
      exportWithPermissions('docx')
    })
  }

  const exportPngBtn = document.getElementById('export-png-btn')
  if (exportPngBtn) {
    exportPngBtn.addEventListener('click', () => {
      exportWithPermissions('png')
    })
  }

  document.getElementById('export-pdf-btn').addEventListener('click', () => {
    exportWithPermissions('pdf')
  })

  document.getElementById('export-custom-btn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0]
      if (!tab) return

      const url = tab.url || ''
      let origin
      try {
        origin = new URL(url).origin + '/*'
      } catch {
        showExportStatus({ success: false, error: 'INVALID URL' })
        return
      }

      chrome.permissions.contains({ origins: [origin] }, (hasPermission) => {
        if (!hasPermission) {
          chrome.permissions.request({ origins: [origin] }, (granted) => {
            if (granted) {
              triggerCustomExport(tab.id)
            } else {
              showExportStatus({ success: false, error: 'PERMISSION DENIED' })
            }
          })
        } else {
          triggerCustomExport(tab.id)
        }
      })
    })
  })

  function triggerCustomExport(tabId) {
    chrome.tabs.sendMessage(tabId, { type: 'CUSTOM_EXPORT' }, (response) => {
      if (chrome.runtime.lastError) {
        showExportStatus({ success: false, error: 'REFRESH TAB FIRST' })
      } else if (response?.success) {
        // Close the popup since the preview tab will open
        window.close()
      } else {
        showExportStatus(response)
      }
    })
  }

  function showExportStatus(response) {
    const statusEl = document.getElementById('export-status')
    if (response?.success) {
      statusEl.querySelector('.status-text').textContent = 'EXPORT COMPLETE'
      statusEl.querySelector('.status-icon').textContent = 'check_circle'
      statusEl.style.display = ''
      setTimeout(() => {
        statusEl.style.display = 'none'
      }, 3000)
    } else {
      statusEl.querySelector('.status-text').textContent = response?.error || 'EXPORT FAILED'
      statusEl.querySelector('.status-icon').textContent = 'error'
      statusEl.style.display = ''
      statusEl.style.borderColor = '#D32F2F'
      statusEl.style.background = '#D32F2F'
      setTimeout(() => {
        statusEl.style.display = 'none'
        statusEl.style.borderColor = ''
        statusEl.style.background = ''
      }, 4000)
    }
  }

  // ===== Utilities =====
  function formatSize(bytes) {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  function formatDate(isoStr) {
    if (!isoStr) return ''
    const d = new Date(isoStr)
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hours = String(d.getHours()).padStart(2, '0')
    const mins = String(d.getMinutes()).padStart(2, '0')
    return `${month}/${day} ${hours}:${mins}`
  }

  function downloadFile(content, filename) {
    const safeFilename = filename.replace(/[/\\?%*:|"<>]/g, '-').trim() || 'MarkItDown_Chat_Export.md'
    chrome.runtime.sendMessage({
      type: 'DOWNLOAD_FILE',
      content: content,
      filename: safeFilename,
      mimeType: 'text/markdown'
    })
  }

  // ===== Listen for storage changes (live updates) =====
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.savedFiles) renderFiles()
    if (changes.tokenUsage) updateMonitorUI()
  })

  // ===== Init =====
  renderFiles()
  updateMonitorUI()
  detectPlatform()
})()
