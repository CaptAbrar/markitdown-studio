/**
 * MarkItDown Companion — Background Service Worker
 * Handles message routing, storage management, badge updates, and prompt delivery.
 */

// ===== Import prompt templates (loaded in same scope for Manifest V3) =====
// Note: In Manifest V3, service workers can't import scripts via importScripts during event handlers.
// Prompt templates are stored as constants here.

const SUMMARY_PROMPTS = {
  normal: `Please provide a comprehensive summary of our entire conversation. Include:

1. **Main Topics Discussed**: List every major topic/question we covered
2. **Key Decisions & Conclusions**: What was decided or agreed upon
3. **Important Details**: Specific facts, figures, URLs, or technical details mentioned
4. **Action Items**: Any tasks, next steps, or to-dos that were identified
5. **Open Questions**: Anything left unresolved or needing follow-up
6. **Context & Background**: Any relevant context that would help someone continue this conversation

Format this as a structured document that I can paste into a new AI chat to seamlessly continue where we left off. Be thorough — don't omit anything that might be relevant for continuation.`,

  study: `Please provide a detailed academic summary of our entire study/research conversation. Include:

1. **Subject & Scope**: What topic(s) we studied and the depth of coverage
2. **Key Concepts Explained**: List each concept with a brief explanation
3. **Definitions & Terminology**: Important terms that were defined
4. **Examples & Analogies**: Notable examples used to explain concepts
5. **Connections & Relationships**: How different concepts relate to each other
6. **Questions Answered**: Each question I asked and a summary of the answer
7. **Areas of Confusion Clarified**: Points that needed extra explanation
8. **Resources & References**: Any books, papers, links, or sources mentioned
9. **Study Progress**: What we've covered vs. what remains
10. **Recommended Next Steps**: What to study or review next

Format this as comprehensive study notes that I can use to continue learning in a new session. Preserve all technical accuracy.`,

  coding: `Please provide a detailed technical summary of our entire coding/development conversation. Include:

1. **Project Overview**: What we were building or debugging
2. **Tech Stack**: Languages, frameworks, libraries, and tools used
3. **Architecture Decisions**: Design patterns, architecture choices, and reasoning
4. **Code Changes Made**: Summary of all code modifications (files changed, functions added/modified)
5. **Key Code Snippets**: The most important code blocks that represent the current state
6. **Bugs Found & Fixed**: Issues encountered and how they were resolved
7. **Configuration Changes**: Any config, environment, or dependency changes
8. **Current State**: What's working, what's not, what's in progress
9. **Known Issues**: Bugs, limitations, or technical debt identified
10. **Next Steps**: Remaining tasks, features to implement, or improvements planned
11. **File Structure**: Relevant file/directory layout if discussed

Format this as a technical handoff document that I can paste into a new coding session. Include actual code where it's essential for understanding the current state.`,

  project: `Please provide a comprehensive project management summary of our entire conversation. Include:

1. **Project Scope**: What the project is about and its objectives
2. **Requirements Gathered**: Functional and non-functional requirements discussed
3. **Decisions Made**: All project decisions with rationale
4. **Timeline & Milestones**: Any deadlines, phases, or milestones mentioned
5. **Tasks Breakdown**: All tasks identified, their status (done/in-progress/todo), and assignments
6. **Dependencies & Blockers**: Items that depend on others or are blocking progress
7. **Risks Identified**: Any risks or concerns raised
8. **Stakeholder Input**: Feedback or requirements from stakeholders mentioned
9. **Resources & Budget**: Any resource allocations or budget discussions
10. **Meeting Notes**: Key discussion points and outcomes
11. **Next Actions**: Prioritized list of what needs to happen next

Format this as a project status document that I can use to continue planning in a new session.`,
}

// ===== Message Handling =====
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GET_SUMMARY_PROMPT':
      handleGetSummaryPrompt(message, sendResponse)
      return true // async response

    case 'DOWNLOAD_FILE':
      handleDownloadFile(message, sendResponse)
      return true // async response

    case 'UPDATE_TOKEN_USAGE':
      handleUpdateTokenUsage(message, sender)
      break

    case 'SAVE_FILES_FROM_WEBAPP':
      handleSaveFiles(message, sendResponse)
      return true

    case 'EXPORT_COMPLETE':
      // Just for badge/notification purposes
      break
  }
})

function handleGetSummaryPrompt(message, sendResponse) {
  const context = message.context || 'normal'
  const prompt = SUMMARY_PROMPTS[context] || SUMMARY_PROMPTS.normal
  sendResponse({ prompt })
}

function handleUpdateTokenUsage(message, sender) {
  const { platform, percentage, statusText } = message

  chrome.storage.local.get({ tokenUsage: {} }, (data) => {
    const usage = data.tokenUsage || {}
    usage[platform] = {
      percentage: percentage || 0,
      statusText: statusText || 'ACTIVE',
      lastUpdated: new Date().toISOString(),
    }
    chrome.storage.local.set({ tokenUsage: usage })

    // Update badge if critical
    if (percentage >= 90) {
      chrome.action.setBadgeText({ text: '⚠' })
      chrome.action.setBadgeBackgroundColor({ color: '#D32F2F' })
    } else if (percentage >= 70) {
      chrome.action.setBadgeText({ text: '!' })
      chrome.action.setBadgeBackgroundColor({ color: '#E65100' })
    } else {
      chrome.action.setBadgeText({ text: '' })
    }
  })
}

function handleSaveFiles(message, sendResponse) {
  const newFiles = message.files || []
  if (newFiles.length === 0) {
    sendResponse({ success: false, error: 'No files to save' })
    return
  }

  chrome.storage.local.get({ savedFiles: [] }, (data) => {
    const existing = data.savedFiles || []
    const merged = [...existing, ...newFiles]

    // Cap at 50 files to avoid storage limits
    const trimmed = merged.slice(-50)

    chrome.storage.local.set({ savedFiles: trimmed }, () => {
      sendResponse({ success: true, count: newFiles.length })
    })
  })
}

// ===== Listen for messages from web pages (via content script bridge) =====
chrome.runtime.onMessageExternal?.addListener((message, sender, sendResponse) => {
  if (message.type === 'MARKITDOWN_SAVE_FILES') {
    handleSaveFiles({ files: message.payload }, sendResponse)
    return true
  }
})

// ===== Installation =====
chrome.runtime.onInstalled.addListener(() => {
  console.log('[MarkItDown Companion] Extension installed/updated.')
  chrome.storage.local.set({
    savedFiles: [],
    tokenUsage: {},
  })
})

// ===== Offscreen Download Manager =====
async function handleDownloadFile(message, sendResponse) {
  const { content, filename, mimeType } = message

  try {
    // 1. Ensure the offscreen document is open
    // We use a try-catch pattern to handle existing/opening states gracefully
    try {
      await chrome.offscreen.createDocument({
        url: 'offscreen/offscreen.html',
        reasons: ['DOM_SCRAPING'],
        justification: 'Create Blob URL for file downloading'
      })
    } catch (err) {
      if (!err.message.includes('Only one offscreen document')) {
        throw err
      }
    }

    // 2. Request the Blob URL from the offscreen document
    chrome.runtime.sendMessage({
      target: 'offscreen',
      type: 'CREATE_BLOB_URL',
      content,
      mimeType
    }, async (response) => {
      if (chrome.runtime.lastError) {
        console.error('Offscreen communication failed:', chrome.runtime.lastError)
        sendResponse({ success: false, error: chrome.runtime.lastError.message })
        return
      }

      if (!response || !response.success) {
        console.error('Failed to create blob URL:', response?.error)
        sendResponse({ success: false, error: response?.error || 'Unknown offscreen error' })
        return
      }

      const blobUrl = response.blobUrl

      // 3. Trigger Chrome download using the extension-internal blobUrl
      try {
        await chrome.downloads.download({
          url: blobUrl,
          filename: filename,
          saveAs: true
        })

        // 4. Revoke blob URL from offscreen memory after starting download
        chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'REVOKE_BLOB_URL',
          blobUrl
        })

        sendResponse({ success: true })
      } catch (err) {
        console.error('Download trigger failed:', err)
        sendResponse({ success: false, error: err.message })
      } finally {
        // 5. Close the offscreen document after a safety delay to allow browser fetching
        setTimeout(() => {
          chrome.offscreen.closeDocument().catch(() => {})
        }, 10000)
      }
    })
  } catch (err) {
    console.error('Error in handleDownloadFile:', err)
    sendResponse({ success: false, error: err.message })
  }
}
