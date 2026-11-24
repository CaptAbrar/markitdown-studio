import { useState, useEffect, useCallback } from 'react'
import { deleteConversion, fetchConversionContent, fetchConversions } from '../lib/api'

const PAGE_SIZE = 10

export function useConversionHistory() {
  const [conversions, setConversions] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchHistory = useCallback(async (pageNum = 1) => {
    setLoading(true)
    try {
      const data = await fetchConversions(pageNum, PAGE_SIZE)
      setConversions(data.conversions || [])
      setTotalPages(Math.max(1, data.totalPages || 1))
      setPage(data.page || pageNum)
    } catch (err) {
      console.error('Failed to fetch conversion history:', err)
      setConversions([])
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    const load = async () => {
      if (mounted) {
        await fetchHistory(1)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [fetchHistory])

  const nextPage = useCallback(() => {
    if (page < totalPages) fetchHistory(page + 1)
  }, [page, totalPages, fetchHistory])

  const prevPage = useCallback(() => {
    if (page > 1) fetchHistory(page - 1)
  }, [page, fetchHistory])

  const getMarkdownContent = useCallback(async (item) => {
    if (!item) return ''
    if (typeof item.markdown_output === 'string') return item.markdown_output
    return fetchConversionContent(item.id, item.key)
  }, [])

  const deleteHistoryItem = useCallback(
    async (id, key) => {
      try {
        await deleteConversion(id, key)
        if (conversions.length === 1 && page > 1) {
          fetchHistory(page - 1)
        } else {
          fetchHistory(page)
        }
        return { success: true }
      } catch (err) {
        console.error('Failed to delete history item:', err)
        return { success: false, error: err.message }
      }
    },
    [page, conversions.length, fetchHistory]
  )

  return {
    conversions,
    loading,
    page,
    totalPages,
    nextPage,
    prevPage,
    getMarkdownContent,
    deleteHistoryItem,
    refresh: () => fetchHistory(page),
  }
}
