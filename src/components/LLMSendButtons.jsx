import { useState, useCallback, useMemo } from 'react'
import { LLM_PROVIDERS, openLLMChat, sendToExtension, queueInjectionsToExtension, buildLLMPayload } from '../lib/llmUrls'

/**
 * LLMSendButtons: Renders branded buttons for sending markdown results to LLM providers.
 * Also includes a "Save to Extension" button for the MarkItDown Companion.
 *
 * Props:
 *   results: Array<{ fileName, markdown?, error?, fileSize?, id?, key?, ... }>
 *   resolveMarkdown?: (item) => Promise<string>
 */
export default function LLMSendButtons({ results, resolveMarkdown }) {
  const [status, setStatus] = useState(null) // { type: 'success'|'fallback'|'error', message: string }
  const [extensionStatus, setExtensionStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  // Selection dialog trigger state
  const [activeProvider, setActiveProvider] = useState(null)
  const [selectedIndices, setSelectedIndices] = useState([])
  const [customPrompt, setCustomPrompt] = useState('')

  const successfulResults = useMemo(
    () => results?.filter((r) => !r.error && (r.markdown || resolveMarkdown)) || [],
    [results, resolveMarkdown]
  )

  const hydrateItems = useCallback(
    async (items) => {
      if (!resolveMarkdown) return items
      return Promise.all(
        items.map(async (item) => {
          if (typeof item.markdown === 'string') return item
          const markdown = await resolveMarkdown(item)
          return { ...item, markdown }
        })
      )
    },
    [resolveMarkdown]
  )

  const handleProviderButtonClick = (providerId) => {
    if (successfulResults.length === 0) return
    setActiveProvider(providerId)
    setSelectedIndices(successfulResults.map(() => true))
  }

  const handleConfirmSend = useCallback(async () => {
    if (!activeProvider || busy) return

    const chosenRaw = successfulResults.filter((_, idx) => selectedIndices[idx])
    if (chosenRaw.length === 0) {
      setStatus({ type: 'error', message: 'Please select at least one file.' })
      return
    }

    const providerId = activeProvider
    const providerName = LLM_PROVIDERS[providerId].name
    setBusy(true)

    try {
      const chosenFiles = await hydrateItems(chosenRaw)
      setActiveProvider(null)

      queueInjectionsToExtension(providerId, chosenFiles, customPrompt)
      const payload = buildLLMPayload(chosenFiles, customPrompt)
      const result = await openLLMChat(providerId, payload)

      if (chosenFiles.length > 1) {
        setStatus({
          type: 'success',
          message: `${chosenFiles.length} files queued. Opening ${providerName} chat... The Companion extension will paste them sequentially.`,
        })
      } else if (result.fallback) {
        setStatus({
          type: 'fallback',
          message: `Content too large for Gemini URL, so it was copied to your clipboard instead. Paste it into the new Gemini chat.`,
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

      setTimeout(() => setStatus(null), 10000)
    } catch (err) {
      console.error(err)
      setActiveProvider(null)
      setStatus({ type: 'error', message: 'Failed to load or send files. Please try again.' })
      setTimeout(() => setStatus(null), 5000)
    } finally {
      setBusy(false)
    }
  }, [activeProvider, busy, successfulResults, selectedIndices, customPrompt, hydrateItems])

  const handleSaveToExtension = useCallback(async () => {
    if (busy) return
    setBusy(true)
    try {
      const hydrated = await hydrateItems(successfulResults)
      const count = sendToExtension(hydrated)
      setExtensionStatus(`${count} file${count > 1 ? 's' : ''} sent to MarkItDown Companion extension.`)
      setTimeout(() => setExtensionStatus(null), 5000)
    } catch (err) {
      console.error(err)
      setStatus({ type: 'error', message: 'Failed to load files for extension.' })
      setTimeout(() => setStatus(null), 5000)
    } finally {
      setBusy(false)
    }
  }, [busy, hydrateItems, successfulResults])

  if (successfulResults.length === 0) return null

  return (
    <div className="mt-xl">
      {/* Section divider */}
      <div className="border-t border-primary pt-md mb-lg">
        <div className="flex items-center gap-sm mb-sm mt-xs">
          <span className="material-symbols-outlined text-primary text-[24px]">send</span>
          <h2 className="text-headline-md md:text-headline-lg text-primary font-bold uppercase tracking-wide">SEND TO LLM</h2>
        </div>
        <p className="text-body-md text-secondary mb-lg">
          Open a new chat with your converted markdown in any LLM.
          {successfulResults.length > 1
            ? ' Choose specific files to inject sequentially.'
            : ''}
        </p>

        {/* LLM Provider Buttons */}
        <div className="flex flex-col sm:flex-row gap-sm mb-md">
          {Object.values(LLM_PROVIDERS).map((provider) => (
            <button
              key={provider.id}
              onClick={() => handleProviderButtonClick(provider.id)}
              disabled={busy}
              id={`send-to-${provider.id}-btn`}
              className="group flex items-center justify-center gap-sm border-2 border-primary
                bg-surface-container-lowest text-primary px-md py-sm
                transition-all duration-200
                hover:text-on-primary cursor-pointer flex-1 disabled:opacity-50"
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
              {provider.logo ? (
                <img
                  src={provider.logo}
                  alt={`${provider.name} Logo`}
                  className="w-[18px] h-[18px] object-contain transition-all duration-200 group-hover:brightness-0 group-hover:invert"
                />
              ) : (
                <span className="material-symbols-outlined text-[18px]">{provider.icon}</span>
              )}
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
          disabled={busy}
          id="save-to-extension-btn"
          className="w-full sm:w-auto flex items-center justify-center gap-sm border border-primary
            bg-transparent text-primary px-md py-sm
            hover:bg-primary hover:text-on-primary
            transition-colors duration-200 cursor-pointer disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">extension</span>
          <span className="text-label-caps">{busy ? 'LOADING...' : 'SAVE TO EXTENSION'}</span>
        </button>
      </div>

      {/* Document Selection Modal */}
      {activeProvider && (
        <div className="fixed inset-0 bg-primary/20 backdrop-blur-[1px] flex items-center justify-center z-50 p-md animate-fade-in">
          <div className="bg-canvas border-[2px] border-primary max-w-[480px] w-full p-lg shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative flex flex-col max-h-[85vh]">
            <h3 className="text-headline-md text-primary uppercase border-b border-primary pb-sm mb-md flex items-center gap-xs">
              <span className="material-symbols-outlined text-primary">filter_alt</span>
              SELECT DOCUMENTS
            </h3>

            <p className="text-body-md text-primary mb-md">
              Select which document(s) you want to send to <strong className="font-bold">{LLM_PROVIDERS[activeProvider].name}</strong>:
            </p>

            {/* Custom Prompt Input */}
            <div className="mb-md">
              <label htmlFor="custom-prompt" className="block text-label-caps text-secondary mb-xs">
                OPTIONAL PROMPT / INSTRUCTIONS
              </label>
              <textarea
                id="custom-prompt"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="E.g., Please review these documents and summarize them..."
                className="w-full bg-surface-container-low border border-primary text-primary text-body-md p-sm focus:outline-none focus:border-on-primary transition-colors min-h-[80px] custom-scrollbar"
              />
            </div>

            {/* Select All Toggle */}
            <div className="flex items-center gap-sm border-b border-primary pb-xs mb-sm">
              <input
                type="checkbox"
                id="select-all-documents"
                checked={selectedIndices.every(Boolean)}
                onChange={(e) => {
                  const checked = e.target.checked
                  setSelectedIndices(selectedIndices.map(() => checked))
                }}
                className="w-4 h-4 accent-primary border border-primary text-primary focus:ring-0 focus:ring-offset-0"
              />
              <label htmlFor="select-all-documents" className="text-label-caps text-secondary cursor-pointer select-none">
                SELECT ALL
              </label>
            </div>

            {/* Checklist (Scrollable) */}
            <div className="flex-grow overflow-y-auto custom-scrollbar mb-lg flex flex-col gap-sm max-h-[30vh] border border-primary p-sm bg-surface-container-lowest">
              {successfulResults.map((item, idx) => (
                <div key={idx} className="flex items-start gap-sm py-xs border-b border-surface last:border-0">
                  <input
                    type="checkbox"
                    id={`doc-select-${idx}`}
                    checked={!!selectedIndices[idx]}
                    onChange={(e) => {
                      const newSel = [...selectedIndices]
                      newSel[idx] = e.target.checked
                      setSelectedIndices(newSel)
                    }}
                    className="w-4 h-4 accent-primary border border-primary text-primary focus:ring-0 focus:ring-offset-0 mt-[3px]"
                  />
                  <label htmlFor={`doc-select-${idx}`} className="flex flex-col cursor-pointer select-none min-w-0 flex-1">
                    <span className="text-body-md text-primary truncate font-medium" title={item.fileName}>
                      {item.fileName}
                    </span>
                    <span className="text-code-md text-secondary" style={{ fontSize: '11px' }}>
                      {(item.fileSize || item.markdown?.length || 0) > 1024
                        ? `${((item.fileSize || item.markdown?.length || 0) / 1024).toFixed(1)} KB`
                        : `${item.fileSize || item.markdown?.length || 0} B`}
                    </span>
                  </label>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-md justify-end">
              <button
                onClick={() => {
                  setActiveProvider(null)
                  setCustomPrompt('')
                }}
                disabled={busy}
                className="flex-grow md:flex-grow-0 bg-transparent border border-primary text-primary text-label-caps px-md py-sm hover:bg-primary hover:text-on-primary transition-colors duration-75 disabled:opacity-50"
              >
                CANCEL
              </button>
              <button
                onClick={handleConfirmSend}
                disabled={busy || !selectedIndices.some(Boolean)}
                className="flex-grow md:flex-grow-0 bg-primary border border-primary text-on-primary text-label-caps px-md py-sm hover:bg-surface-container-lowest hover:text-primary transition-colors duration-75 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy ? 'LOADING...' : 'SEND NOW'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                  ? 'FALLBACK: CONTENT COPIED'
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
