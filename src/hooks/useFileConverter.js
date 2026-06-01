import { useState, useCallback } from 'react'
import { convertFile } from '../lib/converter'
import { validateFile } from '../lib/utils'
import { supabase } from '../lib/supabase'

/**
 * State machine for file conversion flow:
 * idle → file-selected → processing → result | error
 */
export function useFileConverter() {
  const [state, setState] = useState('idle') // idle | file-selected | processing | result | error
  const [files, setFiles] = useState([])
  const [results, setResults] = useState([])
  const [error, setError] = useState(null)
  
  // Progress tracking
  const [processingStatus, setProcessingStatus] = useState('')
  const [processedCount, setProcessedCount] = useState(0)

  const selectFiles = useCallback((selectedFiles) => {
    let validFiles = []
    let errors = []

    for (const f of selectedFiles) {
      const validation = validateFile(f)
      if (validation.valid) {
        validFiles.push(f)
      } else {
        errors.push(`${f.name}: ${validation.error}`)
      }
    }

    if (errors.length > 0) {
      // Just show the first error to avoid huge alerts, or summarize
      setError(errors.join(' | '))
    } else {
      setError(null)
    }

    if (validFiles.length > 0) {
      setFiles((prev) => [...prev, ...validFiles])
      setState('file-selected')
    } else if (files.length === 0) {
      setState('error')
    }
  }, [files])

  const removeFile = useCallback((index) => {
    setFiles((prev) => {
      const newFiles = [...prev]
      newFiles.splice(index, 1)
      if (newFiles.length === 0) {
        setState('idle')
        setError(null)
      }
      return newFiles
    })
  }, [])

  const convert = useCallback(async () => {
    if (files.length === 0) return

    setState('processing')
    setError(null)
    setProcessedCount(0)
    setResults([])

    const batchResults = []
    const batchErrors = []

    for (let i = 0; i < files.length; i++) {
      const currentFile = files[i]
      setProcessingStatus(`EXTRACTING METADATA: ${currentFile.name}...`)
      
      try {
        const conversionResult = await convertFile(currentFile)
        batchResults.push(conversionResult)
        
        // Save to Supabase (non-blocking)
        try {
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            await supabase.from('conversions').insert({
              user_id: user.id,
              file_name: conversionResult.fileName,
              file_size: conversionResult.fileSize,
              file_type: conversionResult.fileType,
              page_count: conversionResult.pageCount,
              processing_time_ms: conversionResult.processingTimeMs,
              markdown_output: conversionResult.markdown,
              status: 'success',
            })
          }
        } catch {
          // Silent fail for DB save
        }
      } catch (err) {
        console.error(`Failed to convert ${currentFile.name}:`, err)
        batchErrors.push(`${currentFile.name}: ${err.message || 'Conversion failed'}`)
        // We push a "failed" result so the UI knows this file failed
        batchResults.push({
          fileName: currentFile.name,
          error: err.message || 'Conversion failed'
        })
      }
      
      setProcessedCount(i + 1)
    }

    setResults(batchResults)
    
    if (batchErrors.length > 0 && batchErrors.length === files.length) {
      // If ALL files failed
      setError('All files failed to convert. ' + batchErrors[0])
      setState('error')
    } else if (batchErrors.length > 0) {
      // Some failed, some succeeded
      setError(`Some files failed to convert: ${batchErrors.join(' | ')}`)
      setState('result')
    } else {
      // All succeeded
      setState('result')
    }

  }, [files])

  const reset = useCallback(() => {
    setFiles([])
    setResults([])
    setError(null)
    setProcessingStatus('')
    setProcessedCount(0)
    setState('idle')
  }, [])

  const dismissError = useCallback(() => {
    setError(null)
    setState(files.length > 0 ? (results.length > 0 ? 'result' : 'file-selected') : 'idle')
  }, [files, results])

  return {
    state,
    files,
    results,
    error,
    processingStatus,
    processedCount,
    totalCount: files.length,
    selectFiles,
    removeFile,
    convert,
    reset,
    dismissError,
  }
}
