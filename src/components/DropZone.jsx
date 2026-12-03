import { useRef, useState, useCallback } from 'react'
import { getAcceptAttribute, getSupportedFormatsLabel } from '../lib/supportedFormats'
import { useLanguage } from '../context/LanguageContext'

export default function DropZone({ onFileSelect, disabled }) {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)
  const supportedFormats = getSupportedFormatsLabel()
  const accept = getAcceptAttribute()
  const { t } = useLanguage()

  const handleDragEvent = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragEnter = useCallback((e) => {
    handleDragEvent(e)
    setIsDragging(true)
  }, [handleDragEvent])

  const handleDragLeave = useCallback((e) => {
    handleDragEvent(e)
    setIsDragging(false)
  }, [handleDragEvent])

  const handleDrop = useCallback((e) => {
    handleDragEvent(e)
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      onFileSelect(Array.from(files))
    }
  }, [handleDragEvent, onFileSelect])

  const handleClick = useCallback(() => {
    if (!disabled) fileInputRef.current?.click()
  }, [disabled])

  const handleFileChange = useCallback((e) => {
    const files = e.target.files
    if (files.length > 0) {
      onFileSelect(Array.from(files))
    }
    e.target.value = ''
  }, [onFileSelect])

  return (
    <div
      id="drop-zone"
      className={`
        w-full min-h-[300px] border border-primary flex flex-col items-center justify-center
        p-xl cursor-pointer transition-colors duration-200 group
        ${isDragging ? 'bg-surface-variant' : 'bg-[#F4F4F0] hover:bg-surface-container-low'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label="Upload file drop zone"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick() }}
    >
      <span
        className="material-symbols-outlined text-[48px] mb-md text-primary group-hover:scale-110 transition-transform duration-200"
        style={{ fontVariationSettings: "'FILL' 0, 'wght' 200" }}
      >
        add
      </span>
      <span className="text-label-caps text-primary">{t('converter.selectFile')}</span>
      <p className="text-body-md text-secondary mt-sm text-center max-w-md">
        {t('converter.dropPrompt')} {supportedFormats}.
      </p>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        multiple
        accept={accept}
        onChange={handleFileChange}
        disabled={disabled}
        id="file-input"
      />
    </div>
  )
}
