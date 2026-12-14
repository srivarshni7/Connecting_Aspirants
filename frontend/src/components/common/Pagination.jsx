import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({ page, totalPages, total, perPage, onPageChange }) {
  if (totalPages <= 1 && total <= perPage) return null

  const from = (page - 1) * perPage + 1
  const to   = Math.min(page * perPage, total)

  const pages = []
  const delta = 2
  for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
    pages.push(i)
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: 'var(--space-4) var(--space-4) 0',
      flexWrap: 'wrap', gap: 'var(--space-3)',
    }}>
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
        {from}–{to} of {total}
      </span>
      <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={16} />
        </button>
        {page > 3 && (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => onPageChange(1)}>1</button>
            {page > 4 && <span style={{ padding: '0 4px', color: 'var(--color-text-muted)' }}>…</span>}
          </>
        )}
        {pages.map(p => (
          <button
            key={p}
            className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        {page < totalPages - 2 && (
          <>
            {page < totalPages - 3 && <span style={{ padding: '0 4px', color: 'var(--color-text-muted)' }}>…</span>}
            <button className="btn btn-ghost btn-sm" onClick={() => onPageChange(totalPages)}>{totalPages}</button>
          </>
        )}
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
