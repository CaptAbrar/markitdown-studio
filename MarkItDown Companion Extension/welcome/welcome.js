/**
 * MarkItDown Companion — Onboarding Welcome Page Script
 */

document.addEventListener('DOMContentLoaded', () => {
  const gotItBtn = document.getElementById('btn-got-it')

  if (gotItBtn) {
    gotItBtn.addEventListener('click', () => {
      // 1. Try to close the tab via Chrome Extension tabs API
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.getCurrent) {
        chrome.tabs.getCurrent((tab) => {
          if (tab && tab.id) {
            chrome.tabs.remove(tab.id, () => {
              if (chrome.runtime.lastError) {
                fallbackCloseOrRedirect()
              }
            })
          } else {
            fallbackCloseOrRedirect()
          }
        })
      } else {
        fallbackCloseOrRedirect()
      }
    })
  }

  function fallbackCloseOrRedirect() {
    try {
      window.close()
    } catch {
      // Ignored
    }

    // If window.close() didn't close the tab, redirect to MarkItDown web application
    setTimeout(() => {
      window.location.href = 'https://markitdown.neosparkx.com'
    }, 150)
  }
})
