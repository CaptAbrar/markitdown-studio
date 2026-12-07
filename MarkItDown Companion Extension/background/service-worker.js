/**
 * MarkItDown Companion — Background Service Worker
 * Handles message routing, storage management, badge updates, and prompt delivery.
 */

// ===== Import prompt templates (loaded in same scope for Manifest V3) =====
// Note: In Manifest V3, service workers can't import scripts via importScripts during event handlers.
// Prompt templates are stored as constants here.

const SUMMARY_PROMPTS = {
  normal: `[CONTEXT HANDOFF REQUEST]

This conversation is near its token limit. Generate a complete summary 
so I can continue in a new session with zero loss.

Structure EXACTLY like this:

---
## CONVERSATION HANDOFF — [DATE & TIME]

### 1. WHAT THIS CONVERSATION WAS ABOUT
- Topic(s) in plain language:
- Why I came here (my original goal or question):
- Tone/mode of this session (e.g. brainstorming / advice / research / 
  problem solving / casual / technical / emotional support / debate):

### 2. WHAT WAS ESTABLISHED
Everything agreed upon, concluded, or confirmed during this session.
Be specific. No vague summaries.
- [Point 1]
- [Point 2]
- ...

### 3. FULL THREAD OF THOUGHT
Reconstruct the flow of this conversation as a tight narrative.
What was asked → what was explored → what direction it went → where it ended.
Do not skip turns. This is the backbone of the handoff.

### 4. DECISIONS MADE
Any choices, plans, or conclusions that were reached:
- Decision:
- Reasoning behind it:
- Confirmed or still tentative:

### 5. THINGS STILL UNRESOLVED
Questions that were raised but not answered.
Topics that were opened but not finished.
- [Item and its current status]

### 6. MY POSITION / CONTEXT
What the AI understood about me by end of this session:
- My background relevant to this topic:
- My constraints (time, resources, knowledge level, preferences):
- My opinion or stance (if I expressed one):
- What I want vs what I don't want:

### 7. IMPORTANT DETAILS (Do not lose these)
Specific names, numbers, dates, links, quotes, references, or facts 
that came up and matter for continuing:

### 8. WHAT NOT TO REPEAT
Things already explained or discussed that the next session 
should skip — don't re-cover ground:

### 9. EXACT NEXT STEP
One sentence. What was I about to do or ask next?

### 10. RESUME PROMPT
Write a single message I can paste at the start of a new chat 
to instantly re-establish context. It should read naturally, 
brief but complete — like I'm catching up a smart friend 
who missed the earlier conversation.
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat.
Be specific over vague. Preserve nuance. If something was 
half-decided, say so. If I was confused about something, say so.
The goal: new session picks up exactly where this one stopped.`,

  study: `[STUDY SESSION SNAPSHOT REQUEST]

This study session is nearing its token limit. Generate a COMPLETE academic handoff document so I can continue in a new session with zero knowledge loss.

Structure EXACTLY like this:

---
## STUDY HANDOFF SNAPSHOT v[DATE]

### 1. SESSION IDENTITY
- Subject / Course code:
- Topic(s) covered this session:
- Textbook(s) / resource(s) in use (author, edition, chapter):
- Study goal that was set at the start:
- Exam / deadline context (if any):

### 2. CONCEPT MAP — WHAT WAS COVERED
For each concept discussed:
- Concept name:
- Core idea (2–3 lines, precise):
- Key formula / theorem / law (with notation used in THIS session):
- Intuition built (any analogy or mental model we developed):
- Status: [Solid ✓ / Shaky ~ / Confused ✗]

### 3. PROBLEMS SOLVED
For each problem worked through:
- Problem statement (full, verbatim if possible):
- Method / approach used:
- Final answer:
- Mistakes made during solving (if any):
- Key insight from this problem:

### 4. WEAK POINTS IDENTIFIED
List every concept or step where confusion appeared:
- Topic:
- Specific sticking point:
- What was tried to resolve it:
- Resolved? [Yes / Partially / No]

### 5. FORMULAS & DEFINITIONS ESTABLISHED
Paste every formula, definition, and identity that was written out in this session.
Use exact notation. Do not paraphrase. This is a reference list.

### 6. MNEMONICS / MEMORY AIDS CREATED
Any tricks, shortcuts, or patterns built during this session:

### 7. WHAT WAS NOT REACHED
Topics or problems that were planned but not covered due to limit:
- List them in intended study order:

### 8. PENDING TASK LIST (Study Queue)
Format each as:
[ ] Topic or problem
    - Why it matters:
    - Prerequisite concepts needed:
    - Estimated difficulty:

### 9. CRITICAL CONTEXT TO CARRY FORWARD
- Any assumptions or conventions used (e.g. sign convention, reference direction, unit system):
- Notation style established in this session:
- Things that were explicitly clarified (don't re-explain these):
- Things still unresolved or debated:

### 10. EXACT NEXT STEP
One sentence. What is the very first thing to do when the session resumes?

### 11. RESUME PROMPT (Paste into new chat)
Write a priming message I can paste at the top of a new study session. It should:
- Set the subject, topic, and level
- Summarize where I am in understanding
- State the immediate next task
- Re-establish any notation or approach conventions
- Tell the AI my weak points so it can teach accordingly

---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Be precise. Use exact formula notation, chapter references, and problem numbers where applicable.
The AI reading this will have zero prior context. Treat this like handing notes to a tutor who was not in the room.`,

  examPrep: `[EXAM PREPARATION SNAPSHOT REQUEST]

This study/review session is nearing its token limit. Generate a COMPLETE exam preparation handoff document so I can continue studying and preparing in a new session with zero knowledge loss.

Structure the output EXACTLY like this:

---
## EXAM PREP SNAPSHOT v[DATE]

### 1. EXAM IDENTITY & SYLLABUS
- Course / Exam Name:
- Date of Exam (if known):
- Main topics/chapters covered so far:
- Scoring criteria / format (MCQ, essay, coding, etc.):

### 2. CORE CONCEPTS & DEFINITIONS
For each concept studied for the exam:
- Concept Name:
- Definition & Explanation (concise but complete):
- Typical exam questions / problems on this concept:
- Important terms/keywords to include in exam answers:

### 3. EXAM PRACTICE PROBLEMS & SOLUTIONS
For each question or practice problem solved:
- Problem:
- Method/Formula to use:
- Step-by-step solution:
- Common pitfalls/traps to avoid:

### 4. MEMORY TECHNIQUES & MNEMONICS
List any mnemonics, study tricks, or key patterns created during this session to memorize concepts:

### 5. STUDENT WEAKNESSES & GAP ANALYSIS
- Areas where I am shaky or still struggling:
- Questions I got wrong and why:
- Topics needing immediate revision/practice:

### 6. EXAM READINESS ASSESSMENT
Based on this session, rate readiness per topic (1–5):
| Topic | Readiness | Key Gap |
|-------|-----------|---------|
| ...   | .../5     | ...     |

### 7. PREDICTED EXAM TRAPS
Any question types or edge cases flagged as likely exam pitfalls:

### 8. PENDING STUDY QUEUE (Prioritized)
[ ] Topic / Problem:
    - Expected difficulty:
    - Resources to use:

### 9. EXACT NEXT STEP
One sentence. What is the very first thing to do/review when the session resumes?

### 10. RESUME PROMPT (Paste into new session)
Write a priming message I can paste at the top of a new chat to resume. It should outline the exam, coverages, areas of weakness, and specify the next study topic.
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Be precise. Do not paraphrase key terms or omit steps. The tutor AI in the next session will have zero prior context.`,

  devProjects: `[CONTEXT SNAPSHOT REQUEST]

This conversation is nearing its token limit. Generate a COMPLETE handoff document so I can continue this work in a new session. Be exhaustive -- I would rather have too much than miss something critical.

Structure the output EXACTLY like this:

---
## HANDOFF SNAPSHOT v[DATE]

### 1. PROJECT IDENTITY
- Project name & type:
- Core goal (1–2 sentences):
- Target platform(s):
- Tech stack (all languages, frameworks, tools, libraries):
- Key dependencies and versions (if discussed):

### 2. ARCHITECTURE & DESIGN DECISIONS
- System architecture overview (brief):
- Key design decisions made (and WHY each was chosen):
- Patterns/approaches explicitly rejected (and why):
- Design system / UI tokens (colors, fonts, spacing -- if applicable):

### 3. CURRENT STATE (AS OF THIS CONVERSATION)
- What is FULLY COMPLETE and working:
- What is PARTIALLY DONE (with exact status):
- What is BLOCKED (and why):

### 4. FILE MAP
List every file that was created or modified, with:
- Full path
- What it does
- Current status (complete / partial / needs revision)
- Any critical code snippets that are hard to reconstruct (paste inline)

### 5. PROBLEMS ENCOUNTERED
For each problem:
- What the problem was
- Root cause identified
- Solution applied (or attempted)
- Whether it's resolved or still open

### 6. PENDING TASK LIST (Ordered by priority)
Format each as:
[ ] Task name
    - Scope:
    - Acceptance criteria:
    - Known complexity/blockers:

### 7. CRITICAL CONTEXT (Things that MUST be carried forward)
- Constraints (performance, budget, client requirements, hardware limits):
- Decisions still pending (not resolved in this session):
- Assumptions made that need validation:
- Things that DO NOT work (avoid these paths):

### 8. EXACT NEXT STEP
One sentence. What is the very next action to take when this resumes?

### 9. PROMPT TO RESUME (Copy-paste into new session)
Write a short system-priming message I can paste at the top of a new chat to re-establish context. It should include role, project, current state, and the next task.

### 10. CODE STATE
- Paste the latest version of any functions/widgets that were being actively modified at the time of this snapshot
- Include any error messages that were not yet resolved
- Include any shell commands that are part of an in-progress workflow

### 11. ENV & CONFIG
- Environment variables or secrets referenced (names only, not values)
- API endpoints defined or in use
- Port numbers, base URLs, service names (Supabase URL, Render service name, etc.)
- Any .env structure discussed

### 12. HARDWARE CONTEXT (if applicable)
- Device model (ESP32 variant, MCU, etc.)
- Pin mapping discussed
- Communication protocol (BLE, UART, I2C, SPI, WiFi)
- Firmware version / Arduino Core version
- Known hardware constraints
---

Write this for an AI with zero memory of this chat. Don't create any artifact now, just give me the output here on chat. Do not summarize loosely. Be precise. Use actual names, paths, values, and code where relevant. This document will be used by an AI in a fresh context window with zero prior knowledge.`,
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

    case 'QUEUE_INJECTIONS_FROM_WEBAPP':
      handleQueueInjections(message, sendResponse)
      return true

    case 'OPEN_CUSTOM_EXPORT':
      handleOpenCustomExport(message, sendResponse)
      return true

    case 'FETCH_IMAGE_AS_BASE64':
      handleFetchImageAsBase64(message, sendResponse)
      return true

    case 'GET_COOKIE':
      handleGetCookie(message, sendResponse)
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
  const { platform, sessionPct, sessionReset, weeklyPct, weeklyReset, efficiency, percentage, statusText } = message

  chrome.storage.local.get({ tokenUsage: {} }, (data) => {
    const usage = data.tokenUsage || {}
    usage[platform] = {
      percentage: percentage !== undefined ? percentage : (sessionPct || 0),
      sessionPct: percentage !== undefined ? percentage : (sessionPct || 0),
      sessionReset: sessionReset || null,
      weeklyPct: weeklyPct || 0,
      weeklyReset: weeklyReset || null,
      efficiency: efficiency || 'BALANCED',
      statusText: statusText || null,
      lastUpdated: new Date().toISOString(),
    }
    chrome.storage.local.set({ tokenUsage: usage })

    // We only show warning badge for Claude's actual token usage, not Gemini
    if (platform === 'claude') {
      const maxPct = Math.max(usage[platform].sessionPct || 0, usage[platform].weeklyPct || 0)

      // Update badge if critical
      if (maxPct >= 90) {
        chrome.action.setBadgeText({ text: '⚠' })
        chrome.action.setBadgeBackgroundColor({ color: '#ef4444' }) // Brutalist critical red
      } else if (maxPct >= 70) {
        chrome.action.setBadgeText({ text: '!' })
        chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' }) // Brutalist warning yellow
      } else {
        chrome.action.setBadgeText({ text: '' })
      }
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

    // Filter out files older than 7 days (silent background cleanup)
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
    const activeExisting = existing.filter((f) => {
      const savedTime = f.savedAt ? new Date(f.savedAt).getTime() : 0
      return savedTime > sevenDaysAgo
    })

    const merged = [...activeExisting, ...newFiles]

    // Cap at 50 files to avoid storage limits
    const trimmed = merged.slice(-50)

    chrome.storage.local.set({ savedFiles: trimmed }, () => {
      sendResponse({ success: true, count: newFiles.length })
    })
  })
}

function handleOpenCustomExport(message, sendResponse) {
  const { messages, metadata } = message
  if (!messages || messages.length === 0) {
    sendResponse({ success: false, error: 'No messages to export' })
    return
  }

  const previewUrl = chrome.runtime.getURL('preview/preview.html')

  chrome.storage.local.set({
    markitdown_custom_export: { messages, metadata }
  }, () => {
    if (chrome.runtime.lastError) {
      console.error('[MarkItDown] Failed to store custom export data:', chrome.runtime.lastError)
      sendResponse({ success: false, error: chrome.runtime.lastError.message })
      return
    }

    chrome.tabs.query({ url: previewUrl }, (tabs) => {
      if (chrome.runtime.lastError) {
        console.warn('[MarkItDown] Tab query fallback to create:', chrome.runtime.lastError.message)
        chrome.tabs.create({ url: previewUrl }, () => {
          sendResponse({ success: true })
        })
        return
      }

      if (tabs && tabs.length > 0) {
        // Tab exists! Focus/activate it
        const tab = tabs[0]
        chrome.tabs.update(tab.id, { active: true }, () => {
          sendResponse({ success: true })
        })
        // If the window is minimized or not focused, bring it to front
        if (tab.windowId !== undefined) {
          chrome.windows.update(tab.windowId, { focused: true })
        }
      } else {
        // Create new tab
        chrome.tabs.create({
          url: previewUrl
        }, () => {
          sendResponse({ success: true })
        })
      }
    })
  })
}

function handleQueueInjections(message, sendResponse) {
  const payload = message.payload || null
  chrome.storage.local.set({ pendingInjections: payload }, () => {
    sendResponse({ success: true })
  })
}

/**
 * Detect genuine image MIME type from response header or magic bytes.
 * Prevents HTML/JSON error pages from being encoded as broken data URIs.
 */
function detectImageMimeType(contentTypeHeader, bytes) {
  const headerMime = (contentTypeHeader || '').split(';')[0].trim().toLowerCase()
  if (headerMime.startsWith('image/')) {
    return headerMime
  }

  // Magic-byte sniffing for octet-stream or missing Content-Type
  if (bytes && bytes.length >= 12) {
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return 'image/png'
    }
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image/jpeg'
    }
    // GIF: 47 49 46 38
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
      return 'image/gif'
    }
    // WEBP: RIFF....WEBP
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return 'image/webp'
    }
    // AVIF: ....ftypavif
    if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      return 'image/avif'
    }
    // BMP: 42 4D
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
      return 'image/bmp'
    }
  }

  // Reject HTML / JSON / plain text error responses
  if (
    headerMime.includes('text/html') ||
    headerMime.includes('application/json') ||
    headerMime.includes('text/plain') ||
    headerMime.includes('application/xml')
  ) {
    return null
  }

  return null
}

const OPTIONAL_IMAGE_CDN_SUFFIXES = [
  ['.oaidalleapiprodscus.blob.core.windows.net', 'https://*.oaidalleapiprodscus.blob.core.windows.net/*'],
  ['.blob.core.windows.net', 'https://*.blob.core.windows.net/*'],
  ['.shutterstock.com', 'https://*.shutterstock.com/*'],
  ['.unsplash.com', 'https://*.unsplash.com/*'],
  ['.cloudfront.net', 'https://*.cloudfront.net/*'],
  ['.amazonaws.com', 'https://*.amazonaws.com/*'],
]

function getOptionalImageOriginPattern(rawUrl) {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return null
    const host = parsed.hostname.toLowerCase()
    for (const [suffix, pattern] of OPTIONAL_IMAGE_CDN_SUFFIXES) {
      const bareDomain = suffix.slice(1)
      if (host === bareDomain || host.endsWith(suffix)) {
        return pattern
      }
    }
  } catch {
    return null
  }
  return null
}

/**
 * Fetch an image URL and return it as a base64 data URI.
 * Runs in the service worker context which has access to host_permissions
 * and can fetch cross-origin resources that content scripts cannot.
 */
async function handleFetchImageAsBase64(message, sendResponse) {
  const { url } = message
  if (!url) {
    sendResponse({ success: false, error: 'No URL provided' })
    return
  }

  // Timeout after 15 seconds to handle large generated PNGs without hanging
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Timeout')), 15000)
  )

  try {
    const fetchPromise = (async () => {
      const attemptFetch = async (credentialsMode) => {
        const res = await fetch(url, {
          method: 'GET',
          credentials: credentialsMode,
          headers: { Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' }
        })
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const arrayBuffer = await res.arrayBuffer()
        const uint8Array = new Uint8Array(arrayBuffer)
        if (uint8Array.length === 0) {
          throw new Error('Empty image body')
        }
        const mimeType = detectImageMimeType(res.headers.get('content-type'), uint8Array)
        if (!mimeType) {
          throw new Error(`Non-image response (${res.headers.get('content-type') || 'unknown'})`)
        }
        return { uint8Array, mimeType }
      }

      // Signed blob/CDN URLs (oaiusercontent / azure blob / S3) can reject credentialed requests;
      // first-party endpoints (chatgpt.com/backend-api/estuary/...) require cookies.
      const isFirstPartyAuth = /https?:\/\/(?:[^/]+\.)?(?:chatgpt\.com|openai\.com|claude\.ai|gemini\.google\.com)\//i.test(url)
      let result
      try {
        result = await attemptFetch(isFirstPartyAuth ? 'include' : 'omit')
      } catch (firstErr) {
        try {
          result = await attemptFetch(isFirstPartyAuth ? 'omit' : 'include')
        } catch {
          throw firstErr
        }
      }

      const { uint8Array, mimeType } = result

      // Convert to base64 with chunking (fast and avoids call stack overflow)
      let binary = ''
      const CHUNK = 8192
      for (let i = 0; i < uint8Array.length; i += CHUNK) {
        binary += String.fromCharCode.apply(null, uint8Array.subarray(i, i + CHUNK))
      }
      return `data:${mimeType};base64,${btoa(binary)}`
    })()

    const base64 = await Promise.race([fetchPromise, timeoutPromise])
    sendResponse({ success: true, base64 })
  } catch (e) {
    const optionalPattern = getOptionalImageOriginPattern(url)
    if (optionalPattern && chrome.permissions?.contains) {
      chrome.permissions.contains({ origins: [optionalPattern] }, (hasPermission) => {
        if (!chrome.runtime.lastError && !hasPermission) {
          chrome.storage.local.set({ pendingImagePermissionOrigin: optionalPattern })
          sendResponse({
            success: false,
            permissionRequired: true,
            origin: optionalPattern,
            error: e.message,
          })
        } else {
          sendResponse({ success: false, error: e.message })
        }
      })
      return
    }
    sendResponse({ success: false, error: e.message })
  }
}

/**
 * Retrieve session cookie value using extension's "cookies" permission
 */
function handleGetCookie(message, sendResponse) {
  const { url, name } = message
  if (!chrome.cookies) {
    sendResponse({ success: false, error: 'cookies API not available' })
    return
  }

  chrome.cookies.get({ url, name }, (cookie) => {
    if (chrome.runtime.lastError) {
      sendResponse({ success: false, error: chrome.runtime.lastError.message })
    } else {
      sendResponse({ success: true, value: cookie ? cookie.value : null })
    }
  })
}

// ===== Listen for messages from web pages (via content script bridge) =====
chrome.runtime.onMessageExternal?.addListener((message, sender, sendResponse) => {
  if (message.type === 'MARKITDOWN_SAVE_FILES') {
    handleSaveFiles({ files: message.payload }, sendResponse)
    return true
  }
})

// ===== Uninstall URL & Onboarding =====
function setupUninstallURL() {
  try {
    const version = chrome.runtime.getManifest()?.version || '1.0.0'
    const uninstallUrl = 'https://markitdown.neosparkx.com/thank-you?utm_source=extension_uninstall&v=' + encodeURIComponent(version)
    if (chrome.runtime?.setUninstallURL) {
      chrome.runtime.setUninstallURL(uninstallUrl, () => {
        if (chrome.runtime.lastError) {
          console.warn('[MarkItDown] Failed to set uninstall URL:', chrome.runtime.lastError)
        } else {
          console.log('[MarkItDown] Uninstall URL registered:', uninstallUrl)
        }
      })
    }
  } catch (err) {
    console.warn('[MarkItDown] Error setting uninstall URL:', err)
  }
}

// Register uninstall URL on service worker startup
setupUninstallURL()

// ===== Installation & Lifecycle =====
chrome.runtime.onInstalled.addListener((details) => {
  console.log('[MarkItDown Companion] Extension installed/updated, reason:', details?.reason)
  chrome.storage.local.set({
    savedFiles: [],
    tokenUsage: {},
  })
  setupUninstallURL()

  if (details?.reason === 'install') {
    chrome.tabs.create({
      url: chrome.runtime.getURL('welcome/welcome.html')
    })
  }
})

// ===== Offscreen Download Manager =====
async function handleDownloadFile(message, sendResponse) {
  const { content, filename, mimeType, dataUrl } = message

  // Direct download for data URLs (e.g. Base64 ZIP, DOCX, PNG)
  if (dataUrl) {
    try {
      await chrome.downloads.download({
        url: dataUrl,
        filename: filename,
        saveAs: true
      })
      sendResponse({ success: true })
    } catch (err) {
      console.error('DataURL download failed:', err)
      sendResponse({ success: false, error: err.message })
    }
    return
  }

  // Firefox Fallback: Use URL.createObjectURL directly since offscreen is not supported
  if (!chrome.offscreen) {
    try {
      const blob = new Blob([content], { type: mimeType })
      const blobUrl = URL.createObjectURL(blob)
      await chrome.downloads.download({
        url: blobUrl,
        filename: filename,
        saveAs: true
      })
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000)
      sendResponse({ success: true })
    } catch (err) {
      console.error('Firefox download failed:', err)
      sendResponse({ success: false, error: err.message })
    }
    return
  }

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
