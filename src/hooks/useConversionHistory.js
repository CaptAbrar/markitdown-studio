import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const PAGE_SIZE = 10

export function useConversionHistory() {
  const [conversions, setConversions] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchHistory = useCallback(async (pageNum = 1) => {
    setLoading(true)
    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

      // Get total count
      const { count } = await supabase
        .from('conversions')
        .select('*', { count: 'exact', head: true })
        .gt('created_at', sevenDaysAgo)

      const total = count || 0
      setTotalPages(Math.max(1, Math.ceil(total / PAGE_SIZE)))

      // Get page data
      const from = (pageNum - 1) * PAGE_SIZE
      const to = from + PAGE_SIZE - 1

      const { data, error } = await supabase
        .from('conversions')
        .select('id, file_name, file_size, file_type, created_at, status, markdown_output')
        .gt('created_at', sevenDaysAgo)
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error
      setConversions(data || [])
      setPage(pageNum)
    } catch {
      setConversions([])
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

  const deleteHistoryItem = useCallback(async (id) => {
    try {
      const { error } = await supabase
        .from('conversions')
        .delete()
        .eq('id', id)

      if (error) throw error

      // Refresh current page. If this was the last item on the page and page > 1, go back a page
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
  }, [page, conversions.length, fetchHistory])

  return {
    conversions,
    loading,
    page,
    totalPages,
    nextPage,
    prevPage,
    deleteHistoryItem,
    refresh: () => fetchHistory(page),
  }
}
