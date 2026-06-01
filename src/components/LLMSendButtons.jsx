import { useState, useCallback } from 'react'
import { LLM_PROVIDERS, buildLLMPayload, openLLMChat, sendToExtension } from '../lib/llmUrls'

/**
 * LLMSendButtons — Renders branded buttons for sending markdown results to LLM providers.
 * Also includes a "Save to Extension" button for the MarkItDown Companion.
 *
 * Props:
 *   results: Array<{ fileName, markdown, error?, ... }>
 */
export default function LLMSendButtons({ results }) {
  const [status, setStatus] = useState(null) // { type: 'success'|'fallback'|'error', message: string }
  const [extensionStatus, setExtensionStatus] = useState(null)

  const successfulResults = results?.filter((r) => !r.error && r.markdown) || []

  const handleSendToLLM = useCallback(
    async (providerId) => {
      if (successfulResults.length === 0) return

      try {
        const payload = buildLLMPayload(results)
        const result = await openLLMChat(providerId, payload)
        const providerName = LLM_PROVIDERS[providerId].name

        if (result.fallback) {
          setStatus({
            type: 'fallback',
            message: `Content too large for Gemini URL — copied to clipboard instead. Paste it into the new Gemini chat.`,
          })
        } else if (result.method === 'clipboard') {
          setStatus({
            type: 'success',
            message: `Markdown copied to clipboard! Paste it into the new ${providerName} chat.`,
          })
        } else {
          setStatus({
            type: 'success',
            message: `Sent to ${providerName} via URL! The content should appear in the chat input.`,
          })
        }

        setTimeout(() => setStatus(null), 8000)
      } catch {
        setStatus({ type: 'error', message: 'Failed to send. Please try again.' })
        setTimeout(() => setStatus(null), 5000)
      }
    },
    [results, successfulResults.length]
  )

  const handleSaveToExtension = useCallback(() => {
    const count = sendToExtension(results)
    setExtensionStatus(`${count} file${count > 1 ? 's' : ''} sent to MarkItDown Companion extension.`)
    setTimeout(() => setExtensionStatus(null), 5000)
  }, [results])

  if (successfulResults.length === 0) return null

  return (
    <div className="mt-xl">
      {/* Section divider */}
      <div className="border-t border-primary pt-md mb-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary text-[18px]">send</span>
          <h2 className="text-label-caps text-primary">SEND TO LLM</h2>
        </div>
        <p className="text-body-md text-secondary mb-lg">
          Open a new chat with your converted markdown in any LLM.
          {successfulResults.length > 1
            ? ` All ${successfulResults.length} files will be combined.`
            : ''}
        </p>

        {/* LLM Provider Buttons */}
        <div className="flex flex-col sm:flex-row gap-sm mb-md">
          {Object.values(LLM_PROVIDERS).map((provider) => (
            <button
              key={provider.id}
              onClick={() => handleSendToLLM(provider.id)}
              id={`send-to-${provider.id}-btn`}
              className="group flex items-center justify-center gap-sm border-2 border-primary
                bg-surface-container-lowest text-primary px-md py-sm
                transition-all duration-200
                hover:text-on-primary cursor-pointer flex-1"
              style={{
                '--hover-bg': provider.hoverColor,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = provider.hoverColor
                e.currentTarget.style.borderColor = provider.hoverColor
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = ''
                e.currentTarget.style.borderColor = ''
              }}
            >
              <span className="material-symbols-outlined text-[18px]">{provider.icon}</span>
              <span className="text-label-caps">{provider.label}</span>
              <span className="material-symbols-outlined text-[14px] opacity-0 group-hover:opacity-100 transition-opacity">
                open_in_new
              </span>
            </button>
          ))}
        </div>

        {/* Save to Extension button */}
        <button
          onClick={handleSaveToExtension}
          id="save-to-extension-btn"
          className="w-full sm:w-auto flex items-center justify-center gap-sm border border-primary
            bg-transparent text-primary px-md py-sm
            hover:bg-primary hover:text-on-primary
            transition-colors duration-200 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">extension</span>
          <span className="text-label-caps">SAVE TO EXTENSION</span>
        </button>
      </div>

      {/* Status Toast */}
      {status && (
        <div
          className={`mt-md border-2 p-md flex items-start gap-sm transition-all duration-300 ${
            status.type === 'error'
              ? 'border-[#D32F2F] bg-[#FFEBEE] text-[#B71C1C]'
              : status.type === 'fallback'
                ? 'border-[#E65100] bg-[#FFF3E0] text-[#BF360C]'
                : 'border-primary bg-primary text-on-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] shrink-0 mt-[2px]">
            {status.type === 'error'
              ? 'error'
              : status.type === 'fallback'
                ? 'warning'
                : 'check_circle'}
          </span>
          <div>
            <span className="text-label-caps block mb-xs">
              {status.type === 'error'
                ? 'ERROR'
                : status.type === 'fallback'
                  ? 'FALLBACK — CONTENT COPIED'
                  : 'READY TO PASTE'}
            </span>
            <p className="text-body-md">{status.message}</p>
          </div>
          <button
            onClick={() => setStatus(null)}
            className="ml-auto shrink-0 opacity-70 hover:opacity-100 transition-opacity"
            aria-label="Dismiss"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
      )}

      {/* Extension Status */}
      {extensionStatus && (
        <div className="mt-sm border border-primary bg-surface-container-low p-sm flex items-center gap-sm">
          <span className="material-symbols-outlined text-[16px] text-primary">extension</span>
          <span className="text-code-md text-primary">{extensionStatus}</span>
        </div>
      )}
    </div>
  )
}
