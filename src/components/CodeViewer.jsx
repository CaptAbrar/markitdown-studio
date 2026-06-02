import { useState, useCallback } from 'react'
import { copyToClipboard } from '../lib/utils'

export default function CodeViewer({ code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    await copyToClipboard(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [code])

  return (
    <div className="relative w-full border border-primary bg-surface-container-lowest p-md md:p-[24px]">
      {/* Copy Button */}
      <button
        onClick={handleCopy}
        aria-label="Copy code"
        id="copy-code-btn"
        className={`
          absolute top-0 right-0 mt-sm mr-sm border border-primary px-sm py-xs
          flex items-center gap-xs transition-colors cursor-pointer
          ${copied
            ? 'bg-primary text-on-primary'
            : 'bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary'
          }
        `}
      >
        <span className="text-label-caps">
          {copied ? 'COPIED!' : 'COPY'}
        </span>
        <span className="material-symbols-outlined text-[14px]">
          {copied ? 'check' : 'content_copy'}
        </span>
      </button>

      {/* Code Display */}
      <div className="w-full h-[400px] overflow-y-auto mt-md custom-scrollbar">
        <pre>
          <code className="text-code-md text-primary whitespace-pre-wrap">
            {code}
          </code>
        </pre>
      </div>
    </div>
  )
}
