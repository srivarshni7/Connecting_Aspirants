import { useState, useCallback } from 'react'

export function usePagination(defaultPerPage = 20) {
  const [page,    setPage]    = useState(1)
  const [perPage, setPerPage] = useState(defaultPerPage)
  const [total,   setTotal]   = useState(0)

  const totalPages = Math.ceil(total / perPage) || 1

  const goToPage = useCallback((p) => {
    setPage(Math.max(1, Math.min(p, totalPages)))
  }, [totalPages])

  return { page, perPage, total, totalPages, setTotal, setPage: goToPage, setPerPage }
}
