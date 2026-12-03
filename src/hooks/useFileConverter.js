import { useState, useCallback } from 'react'
import { convertFile } from '../lib/converter'
import { formatFileSize, validateFile } from '../lib/utils'
import { saveConversion, trackSeoFunnelEvent } from '../lib/api'
import { markConversionCompleted } from '../lib/extensionReviewPrompt'
import { useAuth } from './useAuth'

/**
 * State machine for file conversion flow:
 * idle → file-selected → processing → result | error
 */
export function useFileConverter() {
  const { user } = useAuth()
  const [state, setState] = useState('idle') // idle | file-selected | processing | result | error
  const [files, setFiles] = useState([])
  const [results, setResults] = useState([])
  const [error, setError] = useState(null)
  const [fileSizeLimitExceeded, setFileSizeLimitExceeded] = useState(false)
  const [scannedPdfRequiresOcr, setScannedPdfRequiresOcr] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(null)

  // Progress tracking
  const [processingStatus, setProcessingStatus] = useState('')
  const [processedCount, setProcessedCount] = useState(0)

  const selectFiles = useCallback(
    (selectedFiles) => {
      let validFiles = []
      let errors = []
      let hasFileSizeError = false

      for (const f of selectedFiles) {
        const validation = validateFile(f)
        if (validation.valid) {
          validFiles.push(f)
        } else {
          errors.push(`${f.name}: ${validation.error}`)
          if (validation.code === 'FILE_TOO_LARGE') {
            hasFileSizeError = true
          }
        }
      }

      if (errors.length > 0) {
        setError(errors.join(' | '))
        setFileSizeLimitExceeded(hasFileSizeError)
      } else {
        setError(null)
        setFileSizeLimitExceeded(false)
      }

      if (validFiles.length > 0) {
        setFiles((prev) => [...prev, ...validFiles])
        setState('file-selected')
        setUploadSuccess(
          validFiles.length === 1
            ? `${validFiles[0].name} (${formatFileSize(validFiles[0].size)}) uploaded successfully. Ready to convert.`
            : `${validFiles.length} files uploaded successfully. Ready to convert.`
        )
      } else {
        setUploadSuccess(null)
        if (files.length === 0) {
          setState('error')
        }
      }
    },
    [files]
  )

  const removeFile = useCallback((index) => {
    setFiles((prev) => {
      const newFiles = [...prev]
      newFiles.splice(index, 1)
      if (newFiles.length === 0) {
        setState('idle')
        setError(null)
        setFileSizeLimitExceeded(false)
        setUploadSuccess(null)
      }
      return newFiles
    })
  }, [])

  const convert = useCallback(async () => {
    if (files.length === 0) return

    setState('processing')
    setError(null)
    setFileSizeLimitExceeded(false)
    setScannedPdfRequiresOcr(false)
    setUploadSuccess(null)
    setProcessedCount(0)
    setResults([])

    const batchResults = []
    const batchErrors = []
    let hasScannedPdfOcrError = false

    for (let i = 0; i < files.length; i++) {
      const currentFile = files[i]
      setProcessingStatus(`EXTRACTING METADATA: ${currentFile.name}...`)

      try {
        const conversionResult = await convertFile(currentFile)
        batchResults.push(conversionResult)

        // Save to Cloudflare R2 via authenticated Worker API (non-blocking)
        if (user) {
          try {
            await saveConversion(conversionResult)
          } catch (saveErr) {
            console.warn('Failed to sync conversion to R2:', saveErr)
          }
        }
      } catch (err) {
        console.error(`Failed to convert ${currentFile.name}:`, err)
        if (err?.code === 'SCANNED_PDF_REQUIRES_OCR') {
          hasScannedPdfOcrError = true
        }
        batchErrors.push(`${currentFile.name}: ${err.message || 'Conversion failed'}`)
        batchResults.push({
          fileName: currentFile.name,
          error: err.message || 'Conversion failed',
        })
      }

      setProcessedCount(i + 1)
    }

    setScannedPdfRequiresOcr(hasScannedPdfOcrError)
    setResults(batchResults)

    if (batchResults.some((item) => !item.error)) {
      markConversionCompleted(user?.id)
      trackSeoFunnelEvent(
        'converter_complete',
        typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
      )
    }

    if (batchErrors.length > 0 && batchErrors.length === files.length) {
      setError('All files failed to convert. ' + batchErrors[0])
      setState('error')
    } else if (batchErrors.length > 0) {
      setError(`Some files failed to convert: ${batchErrors.join(' | ')}`)
      setState('result')
    } else {
      setState('result')
    }
  }, [files, user])

  const reset = useCallback(() => {
    setFiles([])
    setResults([])
    setError(null)
    setFileSizeLimitExceeded(false)
    setScannedPdfRequiresOcr(false)
    setUploadSuccess(null)
    setProcessingStatus('')
    setProcessedCount(0)
    setState('idle')
  }, [])

  const dismissError = useCallback(() => {
    setError(null)
    setFileSizeLimitExceeded(false)
    setScannedPdfRequiresOcr(false)
    setState(files.length > 0 ? (results.length > 0 ? 'result' : 'file-selected') : 'idle')
  }, [files, results])

  const dismissUploadSuccess = useCallback(() => {
    setUploadSuccess(null)
  }, [])

  return {
    state,
    files,
    results,
    error,
    fileSizeLimitExceeded,
    scannedPdfRequiresOcr,
    uploadSuccess,
    processingStatus,
    processedCount,
    totalCount: files.length,
    selectFiles,
    removeFile,
    convert,
    reset,
    dismissError,
    dismissUploadSuccess,
  }
}
