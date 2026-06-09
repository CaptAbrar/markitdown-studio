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

  const PLATFORM = 'claude'
  let usageBarEl = null
  let usageLineEl = null
  let domObserver = null
  let warningPanelEl = null
  let currentUsage = { percentage: 0, level: 'normal' }
  let totalTokensUsed = 0
  let warningDismissed = false

  // ===== Initialize =====
  function init() {
    console.log('[MarkItDown] Claude content script loaded')
    setupBridgeListener()
    setupDomObserver() // Setup the DOM reattach observer!
    interceptResponses()
    listenForMessages()
    injectExportButtons()
    checkPendingInjections()

    // Setup active listeners
    window.addEventListener('mid:urlchange', () => {
      pollUsage()
      fetchActiveConversation()
    })

    // Poll immediately and periodically
    setTimeout(pollUsage, 1000)
    setTimeout(fetchActiveConversation, 1500)
    setInterval(pollUsage, 30000)

    // Redraw inline usage line to keep resets counting down in real-time
    setInterval(updateUsageLine, 10000)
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

  // ===== Bridge & Usage State =====
  let usageData = null
  let isCollapsed = false
  let pendingRequests = new Map()

  function makeId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`
  }

  function sendBridgeRequest(kind, payload) {
    const requestId = makeId()
    return new Promise((resolve, reject) => {
      const tid = setTimeout(() => {
        pendingRequests.delete(requestId)
        reject(new Error(`Timeout: ${kind}`))
      }, 15000)

      pendingRequests.set(requestId, { resolve, reject, tid })
      window.postMessage({ mid: 'MarkItDownBridge', type: 'mid:request', requestId, kind, payload }, '*')
    })
  }

  function setupBridgeListener() {
    window.addEventListener('message', (e) => {
      if (e.source !== window) return
      const d = e.data
      if (!d || d.mid !== 'MarkItDownBridge') return

      if (d.type === 'mid:response') {
        const p = pendingRequests.get(d.requestId)
        if (!p) return
        pendingRequests.delete(d.requestId)
        clearTimeout(p.tid)
        if (d.ok) {
          p.resolve(d.payload)
        } else {
          p.reject(new Error(d.error || 'Bridge call failed'))
        }
        return
      }

      if (d.type === 'mid:message_limit') {
        handleSseLimit(d.payload)
      }

      if (d.type === 'mid:conversation') {
        const activeConvId = getConvId()
        if (d.payload.conversationId === activeConvId) {
          processConversationData(d.payload.data)
        }
      }

      if (d.type === 'mid:generation_start') {
        const activeConvId = getConvId()
        if (activeConvId && activeMetrics) {
          activeMetrics.cachedUntil = Date.now() + (5 * 60 * 1000)
          startCacheTimer()
        }
      }
    })
  }

  function handleSseLimit(payload) {
    const parsed = parseFromSSE(payload)
    if (parsed) {
      applyUsageData(parsed)
    }
  }

  async function pollUsage() {
    const orgId = getOrgId()
    if (!orgId) return
    try {
      const raw = await sendBridgeRequest('usage', { orgId })
      const parsed = parseFromEndpoint(raw)
      if (parsed) {
        applyUsageData(parsed)
      }
    } catch (err) {
      console.warn('[MarkItDown] Usage polling failed:', err.message)
    }
  }

  function getOrgId() {
    try {
      return document.cookie.split('; ').find(r => r.trim().startsWith('lastActiveOrg='))?.split('=')[1] || null;
    } catch { return null; }
  }

  function parseFromEndpoint(raw) {
    if (!raw || typeof raw !== 'object') return null
    const norm = (w, hours) => {
      if (!w || typeof w.utilization !== 'number' || !isFinite(w.utilization)) return null
      return { utilization: Math.max(0, Math.min(100, w.utilization)), resets_at: w.resets_at || null, window_hours: hours }
    }
    const a = norm(raw.five_hour, 5)
    const b = norm(raw.seven_day, 168)
    if (!a && !b) return null
    return { five_hour: a, seven_day: b }
  }

  function parseFromSSE(raw) {
    if (!raw?.windows) return null
    const norm = (w, hours) => {
      if (!w || typeof w.utilization !== 'number' || !isFinite(w.utilization)) return null
      const resets_at = (typeof w.resets_at === 'number' && isFinite(w.resets_at))
        ? new Date(w.resets_at * 1000).toISOString() : null
      return { utilization: Math.max(0, Math.min(100, w.utilization * 100)), resets_at, window_hours: hours }
    }
    const a = norm(raw.windows['5h'], 5)
    const b = norm(raw.windows['7d'], 168)
    if (!a && !b) return null
    return { five_hour: a, seven_day: b }
  }

  function applyUsageData(parsed) {
    usageData = parsed
    updateUsageLine()

    const spVal = parsed.five_hour?.utilization || 0
    const wpVal = parsed.seven_day?.utilization || 0

    // Send to background for popup display
    try {
      chrome.runtime.sendMessage({
        type: 'UPDATE_TOKEN_USAGE',
        platform: PLATFORM,
        sessionPct: spVal,
        sessionReset: parsed.five_hour?.resets_at || null,
        weeklyPct: wpVal,
        weeklyReset: parsed.seven_day?.resets_at || null,
        efficiency: getEfficiencyText(parsed)
      }).catch(() => { })
    } catch (e) {
      // Ignore background worker invalidated
    }

    // Show warning if either crosses 90%
    if ((spVal >= 90 || wpVal >= 90) && !warningDismissed) {
      showWarningPanel(Math.max(spVal, wpVal))
    }
  }

  function getEfficiencyText(parsed) {
    const sp = parsed.five_hour?.utilization || 0
    const wp = parsed.seven_day?.utilization || 0
    if (!sp || !wp) return 'BALANCED'
    const ratio = sp / wp
    if (ratio > 1.4) return '🔥 PEAK'
    if (ratio < 0.6) return '💧 LIGHT'
    return '⚖ BALANCED'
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

  // ===== Redesigned premium Brutalist Inline Usage Line =====
  function waitForEl(sel, ms = 30000) {
    return new Promise(resolve => {
      const el = document.querySelector(sel)
      if (el) { resolve(el); return; }
      let tid
      const obs = new MutationObserver(() => {
        const f = document.querySelector(sel)
        if (f) { clearTimeout(tid); obs.disconnect(); resolve(f); }
      })
      obs.observe(document.body, { childList: true, subtree: true })
      tid = setTimeout(() => { obs.disconnect(); resolve(null); }, ms)
    })
  }

  function attachUsageLine() {
    const dropdown = document.querySelector('[data-testid="model-selector-dropdown"]')
    if (!dropdown) return

    // Find the toolbar parent flex row inside the prompt area
    let row = dropdown.parentElement
    for (let i = 0; i < 7; i++) {
      if (!row) break
      const style = getComputedStyle(row)
      if (row.offsetWidth > 200 && (style.display === 'flex' || style.display === 'inline-flex')) break
      row = row.parentElement
    }
    if (!row) return

    injectUsageLine()
    if (usageLineEl && row.nextElementSibling !== usageLineEl) {
      row.after(usageLineEl)
    }
  }

  function setupDomObserver() {
    if (domObserver) return
    domObserver = new MutationObserver(() => {
      const activeConvId = getConvId()

      if (usageLineEl && !document.contains(usageLineEl)) {
        waitForEl('[data-testid="model-selector-dropdown"]').then(el => {
          if (el) attachUsageLine()
        })
      }

      if (activeConvId) {
        if (headerPillsEl && !document.contains(headerPillsEl)) {
          injectHeaderPills()
        }
        if (chatMetricsEl && !document.contains(chatMetricsEl)) {
          injectChatMetrics()
        }
      }

      if (handoffToolbarEl) {
        if (!document.contains(handoffToolbarEl)) {
          document.body.appendChild(handoffToolbarEl)
        }
        positionHandoffToolbar()
      }
    })
    domObserver.observe(document.body, { childList: true, subtree: true })
  }

  function injectUsageLine() {
    if (document.getElementById('markitdown-usage-line')) return

    usageLineEl = document.createElement('div')
    usageLineEl.id = 'markitdown-usage-line'
    usageLineEl.className = 'markitdown-overlay markitdown-usage-line'

    renderUsageLineHtml()
    document.body.appendChild(usageLineEl)
    setupUsageLineListeners()
  }

  function renderUsageLineHtml() {
    if (!usageLineEl) return

    const s = usageData?.five_hour || null
    const w = usageData?.seven_day || null

    const spPct = s ? (Math.round(s.utilization * 10) / 10).toFixed(1) + '%' : '—'
    const wpPct = w ? (Math.round(w.utilization * 10) / 10).toFixed(1) + '%' : '—'

    const sFill = s ? Math.min(s.utilization, 100) : 0
    const wFill = w ? Math.min(w.utilization, 100) : 0

    const sResetMs = s?.resets_at ? Date.parse(s.resets_at) : null
    const wResetMs = w?.resets_at ? Date.parse(w.resets_at) : null

    const sResetText = sResetMs ? `resets in ${fmtCountdown(sResetMs - Date.now())}` : 'no reset'
    const wResetText = wResetMs ? `resets in ${fmtCountdown(wResetMs - Date.now())}` : 'no reset'

    const eff = getEfficiencyText(usageData || {})
    const effClass = eff.includes('PEAK') ? 'markitdown-inline-eff peak' : 'markitdown-inline-eff'

    usageLineEl.replaceChildren();

    const seg1 = createSafeElement('div', { class: 'markitdown-inline-seg' }, [
      createSafeElement('div', { class: 'markitdown-inline-row' }, [
        createSafeElement('span', { class: 'markitdown-inline-label' }, ['SESSION']),
        createSafeElement('span', { class: 'markitdown-inline-pct' }, [spPct])
      ]),
      createSafeElement('div', { class: 'markitdown-inline-track' }, [
        createSafeElement('div', { class: 'markitdown-inline-fill session-fill', style: `width: ${sFill}%` })
      ]),
      createSafeElement('div', { class: 'markitdown-inline-reset' }, [sResetText])
    ]);

    const divider = createSafeElement('div', { class: 'markitdown-inline-divider' });

    const seg2 = createSafeElement('div', { class: 'markitdown-inline-seg' }, [
      createSafeElement('div', { class: 'markitdown-inline-row' }, [
        createSafeElement('span', { class: 'markitdown-inline-label' }, ['WEEKLY']),
        createSafeElement('span', { class: 'markitdown-inline-pct' }, [wpPct])
      ]),
      createSafeElement('div', { class: 'markitdown-inline-track' }, [
        createSafeElement('div', { class: 'markitdown-inline-fill weekly-fill', style: `width: ${wFill}%` })
      ]),
      createSafeElement('div', { class: 'markitdown-inline-reset' }, [wResetText])
    ]);

    const effBadge = createSafeElement('span', { class: effClass }, [`[ ${eff} ]`]);

    const refreshBtn = createSafeElement('button', { class: 'markitdown-inline-refresh', title: 'Refresh usage' });
    
    // SVG element creation
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '10');
    svg.setAttribute('height', '10');
    svg.setAttribute('viewBox', '0 0 12 12');
    svg.setAttribute('fill', 'none');

    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('d', 'M11 6A5 5 0 1 1 6 1');
    path1.setAttribute('stroke', 'currentColor');
    path1.setAttribute('stroke-width', '1.7');
    path1.setAttribute('stroke-linecap', 'round');

    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('d', 'M6 0.5 9.5 0 9.5 3.5Z');
    path2.setAttribute('fill', 'currentColor');

    svg.appendChild(path1);
    svg.appendChild(path2);
    refreshBtn.appendChild(svg);

    usageLineEl.appendChild(seg1);
    usageLineEl.appendChild(divider);
    usageLineEl.appendChild(seg2);
    usageLineEl.appendChild(effBadge);
    usageLineEl.appendChild(refreshBtn);
  }

  function setupUsageLineListeners() {
    if (!usageLineEl) return
    const refreshBtn = usageLineEl.querySelector('.markitdown-inline-refresh')
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async (e) => {
        e.stopPropagation()
        const svg = refreshBtn.querySelector('svg')
        if (svg) svg.style.animation = 'markitdown-spin 0.65s linear infinite'
        try {
          await pollUsage()
        } finally {
          setTimeout(() => {
            if (svg) svg.style.animation = ''
          }, 700)
        }
      })
    }
  }

  function updateUsageLine() {
    attachUsageLine()
    if (usageLineEl) {
      renderUsageLineHtml()
      setupUsageLineListeners()
    }
  }

  // ===== Redesigned 90%+ warning panel (Dark Brutalist Theme) =====
  function showWarningPanel(percentage) {
    if (warningPanelEl) return

    warningPanelEl = document.createElement('div')
    warningPanelEl.id = 'markitdown-warning-panel'
    warningPanelEl.className = 'markitdown-overlay markitdown-warning-panel'
    warningPanelEl.replaceChildren();

    const header = createSafeElement('div', { class: 'markitdown-warning-header' }, [
      createSafeElement('span', { class: 'markitdown-warning-title' }, [`⚠ TOKEN LIMIT ~${Math.round(percentage)}% REACHED`]),
      createSafeElement('button', { class: 'markitdown-dismiss-btn', id: 'markitdown-dismiss-warning' }, ['×'])
    ]);

    const body = createSafeElement('p', { class: 'markitdown-warning-body' }, [
      'You are reaching your Claude utilization limits. Generate a context-variant summary to seamlessly hand off this session to another LLM.'
    ]);

    const select = createSafeElement('select', { class: 'markitdown-prompt-select', id: 'markitdown-context-select' }, [
      createSafeElement('option', { value: 'normal' }, ['General Summary']),
      createSafeElement('option', { value: 'study' }, ['Study / Research']),
      createSafeElement('option', { value: 'examPrep' }, ['Exam-prep']),
      createSafeElement('option', { value: 'devProjects' }, ['Dev Focused Projects'])
    ]);

    const selectRow = createSafeElement('div', { class: 'markitdown-prompt-row' }, [select]);

    const textarea = createSafeElement('textarea', { class: 'markitdown-prompt-preview', id: 'markitdown-prompt-preview', readonly: true });

    const previewContainer = createSafeElement('div', { class: 'markitdown-prompt-preview-container' }, [
      createSafeElement('div', { class: 'markitdown-preview-label' }, ['PROMPT PREVIEW']),
      textarea
    ]);

    const actions = createSafeElement('div', { class: 'markitdown-warning-actions' }, [
      createSafeElement('button', { class: 'markitdown-copy-btn', id: 'markitdown-copy-prompt' }, ['📋 COPY PROMPT']),
      createSafeElement('button', { class: 'markitdown-inject-btn', id: 'markitdown-inject-prompt' }, ['⚡ INJECT INTO CHAT'])
    ]);

    warningPanelEl.appendChild(header);
    warningPanelEl.appendChild(body);
    warningPanelEl.appendChild(selectRow);
    warningPanelEl.appendChild(previewContainer);
    warningPanelEl.appendChild(actions);

    document.body.appendChild(warningPanelEl)

    const selectEl = warningPanelEl.querySelector('#markitdown-context-select')
    const previewEl = warningPanelEl.querySelector('#markitdown-prompt-preview')
    
    // Initial preview setup
    previewEl.value = SummaryPrompts.getPrompt('normal')

    selectEl.addEventListener('change', () => {
      previewEl.value = SummaryPrompts.getPrompt(selectEl.value)
    })

    warningPanelEl.querySelector('#markitdown-dismiss-warning').addEventListener('click', () => {
      warningPanelEl.remove()
      warningPanelEl = null
      warningDismissed = true
    })

    warningPanelEl.querySelector('#markitdown-copy-prompt').addEventListener('click', () => {
      const prompt = previewEl.value
      navigator.clipboard.writeText(prompt).then(() => {
        const btn = warningPanelEl.querySelector('#markitdown-copy-prompt')
        btn.textContent = '✓ COPIED!'
        setTimeout(() => {
          btn.textContent = '📋 COPY PROMPT'
        }, 2000)
      })
    })

    warningPanelEl.querySelector('#markitdown-inject-prompt').addEventListener('click', () => {
      const prompt = previewEl.value
      const success = injectMarkdownIntoChatSilently(prompt, 'Summary Prompt')
      if (success) {
        warningPanelEl.remove()
        warningPanelEl = null
        warningDismissed = true
        showHandoffToolbar()
      } else {
        showToast('Failed to find chat input field', 'error')
        console.error('[MarkItDown] injectMarkdownIntoChatSilently failed to find input.')
        // Fallback: Just show the toolbar anyway so they can proceed manually
        warningPanelEl.remove()
        warningPanelEl = null
        warningDismissed = true
        showHandoffToolbar()
      }
    })
  }

  // ===== Cross-LLM Handoff Toolbar =====
  let handoffToolbarEl = null
  
  function showHandoffToolbar() {
    if (handoffToolbarEl) return

    handoffToolbarEl = document.createElement('div')
    handoffToolbarEl.id = 'markitdown-handoff-toolbar'
    handoffToolbarEl.className = 'markitdown-overlay markitdown-handoff-toolbar'
    handoffToolbarEl.replaceChildren();

    const label = createSafeElement('span', { class: 'markitdown-handoff-label' }, ['CROSS-LLM HANDOFF']);
    
    const chatgptBtn = createSafeElement('button', { class: 'markitdown-handoff-btn chatgpt', 'data-url': 'https://chatgpt.com/' }, [
      createSafeElement('img', { src: chrome.runtime.getURL('icons/ChatGPT-Logo.png'), alt: 'ChatGPT', class: 'handoff-icon' }),
      ' ChatGPT'
    ]);

    const geminiBtn = createSafeElement('button', { class: 'markitdown-handoff-btn gemini', 'data-url': 'https://gemini.google.com/' }, [
      createSafeElement('img', { src: chrome.runtime.getURL('icons/gemini.svg'), alt: 'Gemini', class: 'handoff-icon' }),
      ' Gemini'
    ]);

    const dismissBtn = createSafeElement('button', { class: 'markitdown-dismiss-btn', id: 'markitdown-dismiss-handoff' }, ['×']);

    handoffToolbarEl.appendChild(label);
    handoffToolbarEl.appendChild(chatgptBtn);
    handoffToolbarEl.appendChild(geminiBtn);
    handoffToolbarEl.appendChild(dismissBtn);

    document.body.appendChild(handoffToolbarEl)
    positionHandoffToolbar()

    window.addEventListener('resize', positionHandoffToolbar)
    window.addEventListener('scroll', positionHandoffToolbar, { capture: true })

    handoffToolbarEl.querySelector('#markitdown-dismiss-handoff').addEventListener('click', () => {
      window.removeEventListener('resize', positionHandoffToolbar)
      window.removeEventListener('scroll', positionHandoffToolbar, { capture: true })
      handoffToolbarEl.remove()
      handoffToolbarEl = null
    })

    handoffToolbarEl.querySelectorAll('.markitdown-handoff-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const url = btn.getAttribute('data-url')
        btn.style.opacity = '0.5'
        
        // Scrape messages to find the final summary generated by the assistant
        const messages = scrapeMessages()
        const assistantMsgs = messages.filter(m => m.role === 'assistant')
        
        if (assistantMsgs.length === 0) {
          showToast('No assistant response found yet', 'error')
          btn.style.opacity = '1'
          return
        }

        const lastMsg = assistantMsgs[assistantMsgs.length - 1]
        
        try {
          // Open immediately to bypass popup blockers
          window.open(url, '_blank')
          
          // Copy to clipboard for immediate manual pasting fallback
          await navigator.clipboard.writeText(lastMsg.content)
          
          // Save to chrome.storage for automatic injection in the new tab
          await chrome.storage.local.set({ markitdown_handoff_prompt: lastMsg.content })
          
          showToast('Summary captured & new session opened!')
          btn.style.opacity = '1'
          // Intentionally NOT removing the toolbar so the user can use it again if needed
        } catch (e) {
          showToast('Failed to handoff', 'error')
          btn.style.opacity = '1'
        }
      })
    })
  }

  function findClaudeMessageLimitEl() {
    // 1. Text node walker
    try {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null,
        false
      )
      let node
      while ((node = walker.nextNode())) {
        const txt = node.nodeValue || ''
        if (txt.includes('You are out of free messages') || txt.includes('out of free messages')) {
          let el = node.parentElement
          while (el && el !== document.body) {
            if (el.tagName === 'DIV' && el.textContent.includes('Upgrade')) {
              const rect = el.getBoundingClientRect()
              if (rect.width > 200 && rect.height > 20 && rect.height < 200) {
                return el
              }
            }
            el = el.parentElement
          }
          return node.parentElement
        }
      }
    } catch (e) {
      console.error('[MarkItDown] Error walking text nodes:', e)
    }

    // 2. Query selector fallback - check all divs with text
    try {
      const divs = document.querySelectorAll('div')
      for (const div of divs) {
        const text = div.textContent || ''
        if (text.includes('You are out of free messages') && text.includes('Upgrade')) {
          const rect = div.getBoundingClientRect()
          if (rect.width > 200 && rect.height > 20 && rect.height < 200) {
            return div
          }
        }
      }
    } catch (e) {
      console.error('[MarkItDown] Error finding by selector fallback:', e)
    }

    return null
  }

  function positionHandoffToolbar() {
    if (!handoffToolbarEl) return

    const limitBox = findClaudeMessageLimitEl()
    if (limitBox) {
      const rect = limitBox.getBoundingClientRect()
      const limitStyle = window.getComputedStyle(limitBox)
      const borderRadius = limitStyle.borderRadius

      handoffToolbarEl.style.position = 'fixed'
      handoffToolbarEl.style.top = `${rect.top}px`
      handoffToolbarEl.style.left = `${rect.left}px`
      handoffToolbarEl.style.width = `${rect.width}px`
      handoffToolbarEl.style.height = `${rect.height}px`
      handoffToolbarEl.style.bottom = 'auto'
      handoffToolbarEl.style.transform = 'none'
      handoffToolbarEl.style.margin = '0'
      handoffToolbarEl.style.boxSizing = 'border-box'
      handoffToolbarEl.style.borderRadius = borderRadius || '8px'
      handoffToolbarEl.style.display = 'flex'
      handoffToolbarEl.style.alignItems = 'center'
      handoffToolbarEl.style.justifyContent = 'space-between'
      
      handoffToolbarEl.classList.add('over-limit-box')
    } else {
      handoffToolbarEl.classList.remove('over-limit-box')
      handoffToolbarEl.style.position = 'fixed'
      handoffToolbarEl.style.bottom = '120px'
      handoffToolbarEl.style.top = 'auto'
      handoffToolbarEl.style.left = '50%'
      handoffToolbarEl.style.transform = 'translateX(-50%)'
      handoffToolbarEl.style.width = 'auto'
      handoffToolbarEl.style.height = 'auto'
      handoffToolbarEl.style.borderRadius = '0'
      handoffToolbarEl.style.display = ''
      handoffToolbarEl.style.alignItems = ''
      handoffToolbarEl.style.justifyContent = ''
      handoffToolbarEl.style.margin = ''
      handoffToolbarEl.style.boxSizing = ''
    }
  }

  // ===== Monitor chat mutations to run local estimates =====
  function interceptResponses() {
    const observer = new MutationObserver((mutations) => {
      // Avoid tracking our own UI modifications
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

    const startObserving = () => {
      const conversationArea = document.querySelector('[class*="conversation"]') ||
        document.querySelector('main') ||
        document.body
      if (conversationArea) {
        observer.observe(conversationArea, { childList: true, subtree: true, characterData: true })
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserving)
    } else {
      setTimeout(startObserving, 1000)
    }
  }

  function estimateFromDOM() {
    const messages = scrapeMessages()
    const allText = messages.map((m) => m.content).join('\n')
    const estimated = TokenCounter.estimateTokens(allText)

    if (estimated > totalTokensUsed) {
      totalTokensUsed = estimated
    }

    const limit = TokenCounter.getTokenLimit('claude')
    const { percentage } = TokenCounter.getUsagePercentage(totalTokensUsed, limit)
    
    // Local fallback when real utilization isn't ready
    if (!usageData) {
      usageData = {
        five_hour: { utilization: percentage, resets_at: null, window_hours: 5 },
        seven_day: { utilization: 0, resets_at: null, window_hours: 168 }
      }
    } else if (usageData.five_hour && percentage > usageData.five_hour.utilization) {
      usageData.five_hour.utilization = percentage
    }

    updateUsageLine()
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
    const getClaudeUserScope = (node) => {
      return node.closest('[data-testid="user-message"]') ||
        node.closest('[data-is-user]') ||
        node.closest('.font-user-message') ||
        node
    }

    const getClaudeTurnScope = (node) => {
      let scope = getClaudeUserScope(node)
      let current = scope

      for (let depth = 0; current && depth < 6; depth++) {
        const text = (current.innerText || current.textContent || '').trim()
        const hasCurrentMessage = current.contains(scope)
        const hasAssistantResponse = current.querySelector('.font-claude-response:not(#markdown-artifact)')
        const hasOtherUserMessage = Array.from(current.querySelectorAll('[data-testid="user-message"], .font-user-message, [data-is-user]'))
          .some(userNode => userNode !== scope && !scope.contains(userNode))

        if (
          hasCurrentMessage &&
          !hasAssistantResponse &&
          !hasOtherUserMessage &&
          (current.querySelector('img, picture, source, canvas, [role="img"], [style*="background"]') || text.length > 0)
        ) {
          scope = current
        }

        current = current.parentElement
      }

      return scope
    }

    let nodes = Array.from(document.querySelectorAll(selectors.join(', ')))
      .map(node => {
        const userScope = getClaudeUserScope(node)
        return userScope !== node && userScope.matches('[data-testid="user-message"], .font-user-message, [data-is-user]') ? userScope : node
      })
    nodes = Array.from(new Set(nodes))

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
      const isUserWrapper = node.matches('[data-testid="user-message"], .font-user-message, [data-is-user]') ||
        node.querySelector('[data-testid="user-message"], .font-user-message, [data-is-user]') !== null
      const hasMedia = node.querySelector('img, picture, source, canvas') !== null

      return !nodes.some(otherNode => {
        if (node === otherNode || !node.contains(otherNode)) return false

        // Claude often renders uploaded files as siblings around the inner text
        // node. Keep the broader user/media wrapper so attached images survive.
        if (isUserWrapper || hasMedia) return false

        return true
      })
    })

    nodes.forEach((node) => {
      const mediaScope = getClaudeTurnScope(node)

      // Clone the node and clean it before taking rawHtml to avoid UI pollution in the exported formats
      const cleanNode = node.cloneNode(true)
      
      // Clean buttons safely (preserve content-carrying buttons like DALL-E prompts)
      cleanNode.querySelectorAll('button').forEach(btn => {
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

      // Remove other elements, including screen-reader-only text elements
      cleanNode.querySelectorAll('script, style, svg, .markitdown-overlay, .markitdown-export-group, .ai-exporter-checkbox, .artifact-block, .artifact-block-cell, [data-testid="artifact-preview"], [data-testid="tool-call"], div[class*="thinking"], .thinking, .thought, .sr-only, .visually-hidden, [class*="sr-only"], [class*="visually-hidden"]').forEach(el => el.remove())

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

      // Extract image URLs from the LIVE DOM (before clone) where src is fully resolved
      const images = []
      
      // Helper to validate and add image source
      const addScrapedSrc = (src, imgEl = null) => {
        if (!src) return
        src = src.trim().replace(/^['"]|['"]$/g, '')
        
        // Skip spacer GIFs and tiny icons
        if (
          src.startsWith('data:image/gif') || 
          src.startsWith('data:image/svg') || 
          (src.startsWith('data:image') && src.length < 100)
        ) {
          return
        }

        // Try canvas conversion for ANY loaded image element (blob, https, etc.)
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
          } catch (e) {
            // Canvas tainted by CORS — fall through to push raw URL
          }
        }
        
        if (src.length > 10 && !images.includes(src)) {
          images.push(src)
        }
      }

      const addUrlsFromStyleValue = (styleValue) => {
        if (!styleValue || styleValue === 'none') return
        const matches = styleValue.matchAll(/url\((['"]?)(.*?)\1\)/g)
        for (const match of matches) {
          if (match && match[2]) addScrapedSrc(match[2])
        }
      }

      // 1. Check img tags
      mediaScope.querySelectorAll('img').forEach((img) => {
        // Prioritize lazy-load attributes over spacer src
        const src = img.getAttribute('data-src') || 
                    img.getAttribute('data-original') || 
                    img.getAttribute('data-lazy-src') ||
                    img.getAttribute('data-url') ||
                    img.currentSrc ||
                    img.src || 
                    ''
        addScrapedSrc(src, img)

        const srcset = img.getAttribute('srcset')
        if (srcset) {
          const srcsetSrc = srcset.split(',')[0].trim().split(/\s+/)[0]
          addScrapedSrc(srcsetSrc, img)
        }
      })
      
      // 2. Check picture source tags
      mediaScope.querySelectorAll('picture source, source[srcset]').forEach((source) => {
        const srcset = source.getAttribute('srcset')
        if (srcset) {
          const src = srcset.split(',')[0].trim().split(/\s+/)[0]
          addScrapedSrc(src)
        }
      })

      // 3. Check background-images (inline + computed)
      mediaScope.querySelectorAll('*').forEach((el) => {
        addUrlsFromStyleValue(el.getAttribute('style') || '')

        ;['data-src', 'data-original', 'data-lazy-src', 'data-url', 'href'].forEach(attr => {
          const value = el.getAttribute(attr)
          if (value && /\.(png|jpe?g|webp|gif|avif|svg)(\?|#|$)/i.test(value)) {
            addScrapedSrc(value)
          }
        })

        try {
          const computed = window.getComputedStyle(el)
          addUrlsFromStyleValue(computed.backgroundImage)
          addUrlsFromStyleValue(computed.background)
          addUrlsFromStyleValue(computed.content)
        } catch (e) {}
      })

      // 4. Check canvas elements
      mediaScope.querySelectorAll('canvas').forEach((canvas) => {
        try {
          const dataUrl = canvas.toDataURL('image/png')
          if (dataUrl && dataUrl.length > 100) {
            images.push(dataUrl)
          }
        } catch (e) {}
      })

      const text = ChatExporter.extractCleanText(cleanNode)
      const rawHtml = cleanNode.innerHTML
      if ((!text || text.trim().length < 2) && images.length === 0) return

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

      messages.push({ role, content: text, htmlContent: rawHtml, images })
    })

    return dedupeMessages(messages)
  }

  function dedupeMessages(messages) {
    const seen = new Set()
    let emptyCount = 0
    return messages.filter((msg) => {
      // If content is empty, generate a unique key to prevent eating separate empty turns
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
      group.replaceChildren();

      const mdBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-md'
      }, ['MD']);

      const pdfBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-pdf'
      }, ['PDF']);

      const customBtn = createSafeElement('button', {
        class: 'markitdown-export-btn',
        id: 'markitdown-export-custom'
      }, ['CUSTOM']);

      group.appendChild(mdBtn);
      group.appendChild(pdfBtn);
      group.appendChild(customBtn);
      
      // Inject at the very top of the chatbox container
      chatbox.insertBefore(group, chatbox.firstChild)

      group.querySelector('#markitdown-export-md').addEventListener('click', () => exportChat('markdown'))
      group.querySelector('#markitdown-export-pdf').addEventListener('click', () => exportChat('pdf'))
      group.querySelector('#markitdown-export-custom').addEventListener('click', () => openCustomExport())
    }

    // Try injecting periodically as Claude dynamically renders the chat area and toggles conversations
    setInterval(tryInject, 1000)
  }

  async function convertImagesToBase64(messages) {
    for (const msg of messages) {
      if (msg.images) {
        for (let i = 0; i < msg.images.length; i++) {
          const src = msg.images[i]
          // Skip images already in base64 data URI format
          if (src.startsWith('data:')) continue
          
          // Method 1: Direct fetch (works for same-origin and permissive CORS)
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
          } catch (e) {
            // Direct fetch failed (CORS), try next method
          }

          // Method 2: New Image with crossOrigin + canvas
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
              // Add cache-bust to force CORS re-request
              const separator = src.includes('?') ? '&' : '?';
              img.src = src + separator + '_markitdown_cors=1';
            });
            if (base64 && base64.length > 100) {
              msg.images[i] = base64;
              continue;
            }
          } catch (e) {
            // crossOrigin Image failed, try service worker
          }

          // Method 3: Service worker proxy (bypasses CORS entirely)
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

  async function exportChat(format, sendResponse) {
    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      if (sendResponse) sendResponse({ success: false, error: 'NO MESSAGES FOUND' })
      return
    }

    messages = await convertImagesToBase64(messages)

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
    
    if (sendResponse) sendResponse({ success: true })
  }

  // ===== Custom Export (Preview Tab) =====
  async function openCustomExport() {
    let messages = scrapeMessages()
    if (messages.length === 0) {
      showToast('No messages found to export', 'error')
      return
    }

    messages = await convertImagesToBase64(messages)

    const metadata = {
      title: document.title || 'Claude Chat',
      platform: 'Claude',
      url: window.location.href,
      exportedAt: new Date().toISOString(),
    }

    try {
      chrome.runtime.sendMessage({
        type: 'OPEN_CUSTOM_EXPORT',
        messages: messages,
        metadata: metadata
      }, (response) => {
        if (chrome.runtime.lastError) {
          showToast('Failed to open custom export', 'error')
        } else if (response?.success) {
          showToast('Custom export opened in new tab')
        }
      })
    } catch (e) {
      showToast('Failed to open custom export', 'error')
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

        case 'CUSTOM_EXPORT':
          openCustomExport()
          sendResponse({ success: true })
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

  // ===== Conversation Token Counter & Prompt Cache =====
  let activeMetrics = null
  let cacheTimerInterval = null
  let headerPillsEl = null
  let chatMetricsEl = null

  function getConvId() {
    const m = window.location.pathname.match(/\/chat\/([^/?#]+)/)
    return m ? m[1] : null
  }

  async function fetchActiveConversation() {
    const activeConvId = getConvId()
    if (!activeConvId) {
      clearConversationMetrics()
      return
    }

    const orgId = getOrgId()
    if (!orgId) return

    try {
      const data = await sendBridgeRequest('conversation', { orgId, conversationId: activeConvId })
      if (data) {
        processConversationData(data)
      }
    } catch (err) {
      console.warn('[MarkItDown] Failed to fetch conversation metrics:', err.message)
    }
  }

  function stableStringify(v) {
    const seen = new WeakSet()
    const norm = (x) => {
      if (x === null || typeof x !== 'object') return x
      if (seen.has(x)) return '[Circular]'
      seen.add(x)
      if (Array.isArray(x)) return x.map(norm)
      const out = {}
      for (const k of Object.keys(x).sort()) out[k] = norm(x[k])
      return out
    }
    try { return JSON.stringify(norm(v)) } catch { return '' }
  }

  function stringifyItem(item) {
    if (!item || typeof item !== 'object' || typeof item.type !== 'string') return ''
    if (['thinking', 'redacted_thinking', 'image', 'document'].includes(item.type)) return ''
    if (item.type === 'text' && typeof item.text === 'string') return item.text
    if (item.type === 'tool_use') return stableStringify({ id: item.id, name: item.name, input: item.input })
    if (item.type === 'tool_result') return stableStringify({ tool_use_id: item.tool_use_id, is_error: item.is_error, content: item.content })
    const m = {}
    ['text', 'title', 'url', 'content'].forEach(k => { if (item[k] !== undefined) m[k] = item[k] })
    return Object.keys(m).length ? stableStringify(m) : ''
  }

  function msgText(msg) {
    const parts = []
    for (const item of (Array.isArray(msg?.content) ? msg.content : [])) {
      const s = stringifyItem(item)
      if (s) parts.push(s)
    }
    for (const a of (Array.isArray(msg?.attachments) ? msg.attachments : [])) {
      if (typeof a?.extracted_content === 'string' && a.extracted_content) {
        parts.push(a.extracted_content)
      }
    }
    return parts.join('\n')
  }

  function countTokens(text) {
    if (!text) return 0
    const t = globalThis.GPTTokenizer_o200k_base
    if (!t?.countTokens) return Math.ceil(text.length / 4)
    try {
      return t.countTokens(text)
    } catch {
      return Math.ceil(text.length / 4)
    }
  }

  function calculateTrunkMetrics(trunk) {
    let totalTokens = 0
    let estimatedCost = 0
    let lastAssMs = null

    const lastIndex = trunk.length - 1

    for (let i = 0; i < trunk.length; i++) {
      const msg = trunk[i]
      if (msg.sender === 'assistant' && msg.created_at) {
        const t = Date.parse(msg.created_at)
        if (!lastAssMs || t > lastAssMs) lastAssMs = t
      }

      const text = msgText(msg)
      const tokens = countTokens(text)
      totalTokens += tokens

      // Standard Anthropic Pricing (Input: $3/M, Output: $15/M, Cache Read: $0.30/M)
      if (msg.sender === 'assistant') {
        if (i === lastIndex) {
          estimatedCost += (tokens / 1000000) * 15.00
        } else {
          estimatedCost += (tokens / 1000000) * 0.30
        }
      } else {
        if (i === lastIndex - 1 || (i === lastIndex && lastIndex === 0)) {
          estimatedCost += (tokens / 1000000) * 3.00
        } else {
          estimatedCost += (tokens / 1000000) * 0.30
        }
      }
    }

    return {
      totalTokens,
      estimatedCost,
      cachedUntil: lastAssMs ? lastAssMs + (5 * 60 * 1000) : null
    }
  }

  async function processConversationData(data) {
    if (!data) return

    try {
      const msgs = Array.isArray(data.chat_messages) ? data.chat_messages : []
      const byId = new Map(msgs.filter(m => m?.uuid).map(m => [m.uuid, m]))
      const leaf = data.current_leaf_message_uuid
      if (!leaf) {
        clearConversationMetrics()
        return
      }

      const trunk = []
      let cur = leaf
      const ROOT = '00000000-0000-4000-8000-000000000000'
      while (cur && cur !== ROOT) {
        const m = byId.get(cur)
        if (!m) break
        trunk.push(m)
        cur = m.parent_message_uuid
      }
      trunk.reverse()

      const metrics = calculateTrunkMetrics(trunk)
      activeMetrics = metrics

      updateHeaderPillUI()
      updateChatMetricsUI()
      startCacheTimer()
    } catch (err) {
      console.error('[MarkItDown] Error processing conversation tree:', err)
    }
  }

  function injectHeaderPills() {
    const trigger = document.querySelector('[data-testid="chat-menu-trigger"]')
    if (!trigger) return
    const parent = trigger.parentElement
    if (!parent) return

    if (!headerPillsEl) {
      headerPillsEl = document.createElement('div')
      headerPillsEl.id = 'markitdown-header-pills'
      headerPillsEl.className = 'markitdown-header-pills'
    }

    if (!parent.contains(headerPillsEl)) {
      parent.insertBefore(headerPillsEl, trigger)
    }
  }

  function formatTokenCount(n) {
    if (!n) return '0 tokens'
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M tokens`
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k tokens`
    return `${n} tokens`
  }

  function updateHeaderPillUI() {
    if (!activeMetrics) {
      if (headerPillsEl) headerPillsEl.remove()
      return
    }

    injectHeaderPills()
    if (!headerPillsEl) return

    const total = activeMetrics.totalTokens
    const formattedTokens = formatTokenCount(total)
    const pct = Math.max(0, Math.min(100, (total / 200000) * 100))

    headerPillsEl.replaceChildren();

    const pill1 = createSafeElement('div', {
      class: 'markitdown-header-pill',
      title: 'Approximate token count for this conversation (excludes system prompt)'
    }, [
      createSafeElement('span', { class: 'markitdown-pill-icon' }, ['⬡']),
      createSafeElement('span', { class: 'markitdown-pill-val' }, [formattedTokens]),
      createSafeElement('div', { class: 'markitdown-pill-bar' }, [
        createSafeElement('div', { class: 'markitdown-pill-bar-fill', style: `width: ${pct}%` })
      ])
    ]);

    const pill2 = createSafeElement('div', {
      id: 'markitdown-cache-pill',
      class: 'markitdown-header-pill cache-pill markitdown-hidden',
      title: 'Prompt cache active — continuing this chat is free. Expires 5 mins after last reply.'
    }, [
      createSafeElement('span', { class: 'markitdown-pill-icon' }, ['◎']),
      createSafeElement('span', { class: 'markitdown-pill-val' }, [
        'cached ',
        createSafeElement('span', { class: 'markitdown-cache-timer-header' }, ['0:00'])
      ])
    ]);

    headerPillsEl.appendChild(pill1);
    headerPillsEl.appendChild(pill2);
    updateCachePillsUI()
  }

  function injectChatMetrics() {
    const header = document.querySelector('header') || 
                   document.querySelector('nav') || 
                   document.querySelector('[data-testid="chat-menu-trigger"]')?.closest('div')
    if (!header) return

    if (!chatMetricsEl) {
      chatMetricsEl = document.createElement('div')
      chatMetricsEl.id = 'markitdown-chat-metrics'
      chatMetricsEl.className = 'markitdown-chat-metrics markitdown-overlay'
    }

    // Try to find the chat name element inside the header to align with it
    const chatTitle = document.title.replace(/\s*-\s*Claude$/, '').trim()
    let titleEl = null
    if (chatTitle) {
      const elements = header.querySelectorAll('button, div, span, h1, h2')
      for (const el of elements) {
        if (el.textContent.trim() === chatTitle) {
          titleEl = el
          break
        }
      }
    }

    if (titleEl) {
      // If we found the title element, target its parent container or the element itself
      const targetContainer = titleEl.tagName === 'BUTTON' ? titleEl.parentElement : titleEl
      targetContainer.style.position = 'relative'
      chatMetricsEl.style.left = '0'
      if (chatMetricsEl.parentElement !== targetContainer) {
        targetContainer.appendChild(chatMetricsEl)
      }
    } else {
      // Fallback to header injection with standard offset
      header.style.position = 'relative'
      chatMetricsEl.style.left = '64px'
      if (chatMetricsEl.parentElement !== header) {
        header.appendChild(chatMetricsEl)
      }
    }
  }

  function updateChatMetricsUI() {
    if (!activeMetrics) {
      if (chatMetricsEl) chatMetricsEl.remove()
      return
    }

    injectChatMetrics()
    if (!chatMetricsEl) return

    const total = activeMetrics.totalTokens
    const formattedTokens = total.toLocaleString()
    const formattedCost = activeMetrics.estimatedCost.toFixed(4)

    chatMetricsEl.replaceChildren();

    const span1 = createSafeElement('span', { class: 'markitdown-metric-item' }, [
      'Length: ',
      createSafeElement('span', { class: 'markitdown-metric-val' }, [`${formattedTokens} tokens`])
    ]);

    const divider1 = createSafeElement('span', { class: 'markitdown-metric-divider' }, ['|']);

    const span2 = createSafeElement('span', { class: 'markitdown-metric-item' }, [
      'Cost: ',
      createSafeElement('span', { class: 'markitdown-metric-val' }, [`$${formattedCost}`])
    ]);

    const cacheSpan = createSafeElement('span', { id: 'markitdown-cache-metrics-item', class: 'markitdown-hidden' }, [
      createSafeElement('span', { class: 'markitdown-metric-divider' }, ['|']),
      createSafeElement('span', { class: 'markitdown-metric-item' }, [
        'Cached for: ',
        createSafeElement('span', { class: 'markitdown-metric-val markitdown-cache-timer-sub' }, ['0:00'])
      ])
    ]);

    chatMetricsEl.appendChild(span1);
    chatMetricsEl.appendChild(divider1);
    chatMetricsEl.appendChild(span2);
    chatMetricsEl.appendChild(cacheSpan);
    updateCachePillsUI()
  }

  function startCacheTimer() {
    if (cacheTimerInterval) clearInterval(cacheTimerInterval)

    const tick = () => {
      if (!activeMetrics || !activeMetrics.cachedUntil) {
        clearInterval(cacheTimerInterval)
        updateCachePillsUI()
        return
      }

      const now = Date.now()
      const timeRemaining = activeMetrics.cachedUntil - now

      if (timeRemaining <= 0) {
        clearInterval(cacheTimerInterval)
        activeMetrics.cachedUntil = null
        updateCachePillsUI()
        return
      }

      const totalSec = Math.max(0, Math.ceil(timeRemaining / 1000))
      const min = Math.floor(totalSec / 60)
      const sec = totalSec % 60
      const formattedTime = `${min}:${String(sec).padStart(2, '0')}`

      const headerTimer = document.querySelector('.markitdown-cache-timer-header')
      const subTimer = document.querySelector('.markitdown-cache-timer-sub')

      if (headerTimer) headerTimer.textContent = formattedTime
      if (subTimer) subTimer.textContent = formattedTime
    }

    tick()
    cacheTimerInterval = setInterval(tick, 1000)
  }

  function updateCachePillsUI() {
    const now = Date.now()
    const isCached = activeMetrics && activeMetrics.cachedUntil && activeMetrics.cachedUntil > now

    const cachePill = document.getElementById('markitdown-cache-pill')
    const cacheMetricsItem = document.getElementById('markitdown-cache-metrics-item')

    if (isCached) {
      if (cachePill) cachePill.classList.remove('markitdown-hidden')
      if (cacheMetricsItem) cacheMetricsItem.classList.remove('markitdown-hidden')
    } else {
      if (cachePill) cachePill.classList.add('markitdown-hidden')
      if (cacheMetricsItem) cacheMetricsItem.classList.add('markitdown-hidden')
    }
  }

  function clearConversationMetrics() {
    activeMetrics = null
    if (cacheTimerInterval) clearInterval(cacheTimerInterval)
    if (headerPillsEl) headerPillsEl.remove()
    if (chatMetricsEl) chatMetricsEl.remove()
  }

  // ===== Start =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
