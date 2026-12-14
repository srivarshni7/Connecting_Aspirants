import React from 'react'
import { formatStatus, statusBadgeClass } from '../../utils/formatters'

export function StatusBadge({ status, className = '' }) {
  if (!status) return null
  return (
    <span className={`badge ${statusBadgeClass(status)} ${className}`}>
      {formatStatus(status)}
    </span>
  )
}
