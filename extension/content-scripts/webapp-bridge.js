/**
 * MarkItDown Companion — Web App Bridge
 * Content script that runs on the MarkItDown web app domain.
 * Listens for postMessage events from the web app and saves files to extension storage.
 *
 * This script is dynamically injected when the user visits their MarkItDown instance.
 * It connects the "Save to Extension" button in the web app to chrome.storage.
 */

;(function () {
  'use strict'

  console.log('[MarkItDown] Web app bridge loaded')

  // Listen for messages from the MakeItMark web app
  window.addEventListener('message', (event) => {
    // Only accept messages from the same origin
    if (event.source !== window) return
    if (!event.data) return

    if (event.data.type === 'MARKITDOWN_SAVE_FILES') {
      const files = event.data.payload
      if (!Array.isArray(files) || files.length === 0) return

      console.log(`[MarkItDown] Received ${files.length} file(s) from web app`)

      // Send to background script for storage
      try {
        if (!chrome?.runtime?.sendMessage) throw new Error('Extension context unavailable')
        chrome.runtime.sendMessage(
          {
            type: 'SAVE_FILES_FROM_WEBAPP',
            files: files,
          },
          (response) => {
            // Send confirmation back to the web app
            window.postMessage(
              {
                type: 'MARKITDOWN_SAVE_CONFIRMED',
                payload: {
                  success: response?.success || false,
                  count: response?.count || 0,
                },
              },
              '*'
            )
          }
        )
      } catch (err) {
        console.warn('[MarkItDown] Extension communication failed:', err)
      }
    } else if (event.data.type === 'MARKITDOWN_QUEUE_INJECTIONS') {
      const queuePayload = event.data.payload
      if (!queuePayload) return

      console.log(`[MarkItDown] Received pending injections for ${queuePayload.providerId} from web app`)

      try {
        if (!chrome?.runtime?.sendMessage) throw new Error('Extension context unavailable')
        chrome.runtime.sendMessage(
          {
            type: 'QUEUE_INJECTIONS_FROM_WEBAPP',
            payload: queuePayload,
          },
          (response) => {
            window.postMessage(
              {
                type: 'MARKITDOWN_QUEUE_CONFIRMED',
                payload: {
                  success: response?.success || false,
                },
              },
              '*'
            )
          }
        )
      } catch (err) {
        console.warn('[MarkItDown] Extension communication failed:', err)
      }
    }
  })

  // Inject a small indicator that the extension is connected
  function showExtensionBadge() {
    // Check if we're actually on a MarkItDown page
    const isMarkItDown =
      document.title?.toLowerCase().includes('markitdown') ||
      document.title?.toLowerCase().includes('markdown converter') ||
      document.querySelector('[id*="convert"]')

    if (!isMarkItDown) return

    // Don't inject twice
    if (document.getElementById('markitdown-extension-badge')) return

    const badge = document.createElement('div')
    badge.id = 'markitdown-extension-badge'
    badge.style.cssText = `
      position: fixed;
      bottom: 8px;
      left: 8px;
      z-index: 99999;
      background: #000;
      color: #fff;
      padding: 4px 10px;
      font-family: 'JetBrains Mono', monospace, system-ui;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border: 1px solid #000;
      opacity: 0.7;
      transition: opacity 0.2s ease;
      cursor: default;
      border-radius: 0 !important;
    `
    badge.textContent = '✓ EXTENSION CONNECTED'
    badge.title = 'MarkItDown Companion extension is active'

    badge.addEventListener('mouseenter', () => { badge.style.opacity = '1' })
    badge.addEventListener('mouseleave', () => { badge.style.opacity = '0.7' })

    document.body.appendChild(badge)

    // Auto-hide after 5 seconds
    setTimeout(() => {
      badge.style.opacity = '0.3'
    }, 5000)
  }

  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showExtensionBadge)
  } else {
    setTimeout(showExtensionBadge, 1000)
  }
})()
