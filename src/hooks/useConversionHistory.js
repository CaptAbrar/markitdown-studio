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
      // Get total count
      const { count } = await supabase
        .from('conversions')
        .select('*', { count: 'exact', head: true })

      const total = count || 0
      setTotalPages(Math.max(1, Math.ceil(total / PAGE_SIZE)))

      // Get page data
      const from = (pageNum - 1) * PAGE_SIZE
      const to = from + PAGE_SIZE - 1

      const { data, error } = await supabase
        .from('conversions')
        .select('id, file_name, file_size, file_type, created_at, status, markdown_output')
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
    fetchHistory(1)
  }, [fetchHistory])

  const nextPage = useCallback(() => {
    if (page < totalPages) fetchHistory(page + 1)
  }, [page, totalPages, fetchHistory])

  const prevPage = useCallback(() => {
    if (page > 1) fetchHistory(page - 1)
  }, [page, fetchHistory])

  return {
    conversions,
    loading,
    page,
    totalPages,
    nextPage,
    prevPage,
    refresh: () => fetchHistory(page),
  }
}
