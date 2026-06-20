/**
 * LLM provider configurations and utilities for sending markdown to AI chats.
 */

export const LLM_PROVIDERS = {
  claude: {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    icon: 'neurology',
    logo: '/claude-ai-icon.svg',
    hoverColor: '#D97706',
    label: 'SEND TO CLAUDE',
    maxUrlLength: 0, // Claude doesn't support URL query params
  },
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    icon: 'chat',
    logo: '/ChatGPT-Logo.png',
    hoverColor: '#10A37F',
    label: 'SEND TO CHATGPT',
    maxUrlLength: 0,
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    icon: 'auto_awesome',
    logo: '/gemini.svg',
    hoverColor: '#4285F4',
    label: 'SEND TO GEMINI',
    maxQueryLength: 6000, // Gemini supports ?q= param, but with limits
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    icon: 'psychology',
    logo: '/deepseek.svg',
    hoverColor: '#4D6BFE',
    label: 'SEND TO DEEPSEEK',
    maxUrlLength: 0,
  },
  grok: {
    id: 'grok',
    name: 'Grok',
    url: 'https://grok.com/',
    icon: 'bolt',
    logo: '/grok-light.svg',
    hoverColor: '#1DA1F2',
    label: 'SEND TO GROK',
    maxUrlLength: 0,
  },
}

/**
 * Combines multiple conversion results into a single prompt-ready payload.
 * Each file is separated by a header and horizontal rule.
 */
export function buildLLMPayload(results, customPrompt = '') {
  const successfulResults = results.filter((r) => !r.error && r.markdown)

  if (successfulResults.length === 0) return ''

  const baseHeader = `I'm sharing ${successfulResults.length} document${successfulResults.length > 1 ? 's' : ''} converted to Markdown. Please review and assist me with the content:\n\n`
  const header = customPrompt ? `${customPrompt}\n\n---\n\n${baseHeader}` : baseHeader

  const body = successfulResults
    .map((r, i) => {
      const separator = successfulResults.length > 1 ? `---\n\n## 📄 File ${i + 1}: ${r.fileName}\n\n` : ''
      return `${separator}${r.markdown}`
    })
    .join('\n\n')

  return header + body
}

/**
 * Opens an LLM chat with the markdown content.
 * For Gemini, attempts URL query param first; falls back to clipboard for large payloads.
 * For others, always copies to clipboard.
 *
 * Returns { method: 'url' | 'clipboard', fallback: boolean }
 */
export async function openLLMChat(providerId, payload) {
  const provider = LLM_PROVIDERS[providerId]
  if (!provider) throw new Error(`Unknown provider: ${providerId}`)

  // Try Gemini URL query param approach
  if (providerId === 'gemini' && payload.length <= provider.maxQueryLength) {
    const url = `${provider.url}?q=${encodeURIComponent(payload)}`
    window.open(url, '_blank')
    return { method: 'url', fallback: false }
  }

  // Clipboard approach for all providers (and Gemini fallback)
  try {
    await navigator.clipboard.writeText(payload)
  } catch {
    // Fallback for older browsers
    const textarea = document.createElement('textarea')
    textarea.value = payload
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
  }

  window.open(provider.url, '_blank')

  return {
    method: 'clipboard',
    fallback: providerId === 'gemini',
  }
}

/**
 * Sends markdown results to the MarkItDown Companion extension via postMessage.
 * The extension's webapp-bridge content script listens for this event.
 */
export function sendToExtension(results) {
  const files = results
    .filter((r) => !r.error && r.markdown)
    .map((r) => ({
      fileName: r.fileName,
      markdown: r.markdown,
      fileSize: r.fileSize,
      savedAt: new Date().toISOString(),
    }))

  window.postMessage(
    {
      type: 'MARKITDOWN_SAVE_FILES',
      payload: files,
    },
    '*'
  )

  return files.length
}

/**
 * Queues separate files for sequential injection in the Companion extension.
 */
export function queueInjectionsToExtension(providerId, selectedFiles, customPrompt = '') {
  const payload = {
    providerId: providerId,
    queue: selectedFiles.map((f, i) => {
      let markdown = f.markdown
      // Prepend custom prompt to the very first file in the queue
      if (i === 0 && customPrompt) {
        markdown = `${customPrompt}\n\n---\n\n${markdown}`
      }
      return {
        fileName: f.fileName,
        markdown: markdown,
      }
    }),
  }

  window.postMessage(
    {
      type: 'MARKITDOWN_QUEUE_INJECTIONS',
      payload: payload,
    },
    '*'
  )
}
