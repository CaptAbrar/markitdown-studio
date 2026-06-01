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
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [processingStatus, setProcessingStatus] = useState('')

  const selectFile = useCallback((selectedFile) => {
    const validation = validateFile(selectedFile)
    if (!validation.valid) {
      setError(validation.error)
      setState('error')
      return
    }
    setFile(selectedFile)
    setError(null)
    setState('file-selected')
  }, [])

  const convert = useCallback(async () => {
    if (!file) return

    setState('processing')
    setProcessingStatus('EXTRACTING METADATA...')
    setError(null)

    try {
      // Simulate stages for UX
      const statusTimer = setTimeout(() => {
        setProcessingStatus('GENERATING MARKDOWN...')
      }, 1500)

      const conversionResult = await convertFile(file)

      clearTimeout(statusTimer)
      setResult(conversionResult)
      setState('result')

      // Save to Supabase with user_id (RLS handles ownership)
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
        // Silent fail for DB save — don't block user
      }
    } catch (err) {
      setError(err.message || 'Conversion failed. Please try again.')
      setState('error')
    }
  }, [file])

  const reset = useCallback(() => {
    setFile(null)
    setResult(null)
    setError(null)
    setProcessingStatus('')
    setState('idle')
  }, [])

  const dismissError = useCallback(() => {
    setError(null)
    setState(file ? 'file-selected' : 'idle')
  }, [file])

  return {
    state,
    file,
    result,
    error,
    processingStatus,
    selectFile,
    convert,
    reset,
    dismissError,
  }
}
