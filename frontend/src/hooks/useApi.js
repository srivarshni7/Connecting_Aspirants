import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * Generic data-fetching hook.
 * Usage: const { data, loading, error, refetch } = useApi(fn, deps)
 */
export function useApi(fetchFn, deps = [], options = {}) {
  const { immediate = true, initialData = null } = options
  const [data,    setData]    = useState(initialData)
  const [loading, setLoading] = useState(immediate)
  const [error,   setError]   = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchFn(...args)
      if (mountedRef.current) {
        setData(res.data?.data ?? res.data)
      }
      return res.data?.data ?? res.data
    } catch (err) {
      if (mountedRef.current) {
        setError(err.displayMessage || err.response?.data?.message || 'An error occurred')
      }
      throw err
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (immediate) execute()
  }, [execute]) // eslint-disable-line react-hooks/exhaustive-deps

  return { data, loading, error, refetch: execute }
}

/**
 * Mutation hook for POST/PATCH/DELETE operations.
 * Usage: const { mutate, loading, error } = useMutation(fn)
 */
export function useMutation(mutateFn) {
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(null)

  const mutate = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await mutateFn(...args)
      return res.data?.data ?? res.data
    } catch (err) {
      const msg = err.displayMessage || err.response?.data?.message || 'Operation failed'
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [mutateFn])

  return { mutate, loading, error, clearError: () => setError(null) }
}
