/**
 * Formatting helpers for dates, currency, status labels, etc.
 */

export function formatDate(dateStr, options = {}) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (isNaN(date)) return '—'
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  })
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (isNaN(date)) return '—'
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRelativeTime(dateStr) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (isNaN(date)) return '—'
  const diff = Date.now() - date.getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)

  if (mins < 1)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7)   return `${days}d ago`
  return formatDate(dateStr)
}

export function formatCurrency(amount, currency = 'INR') {
  if (amount == null || isNaN(amount)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(n) {
  if (n == null) return '—'
  return new Intl.NumberFormat('en-IN').format(n)
}

export function formatPercent(value, decimals = 0) {
  if (value == null) return '—'
  return `${Number(value).toFixed(decimals)}%`
}

// Status → human label
const STATUS_LABELS = {
  new:             'New',
  under_review:    'Under Review',
  approved:        'Approved',
  rejected:        'Rejected',
  draft:           'Draft',
  sent:            'Sent',
  accepted:        'Accepted',
  not_started:     'Not Started',
  in_progress:     'In Progress',
  on_hold:         'On Hold',
  completed:       'Completed',
  unpaid:          'Unpaid',
  partially_paid:  'Partially Paid',
  paid:            'Paid',
  overdue:         'Overdue',
  present:         'Present',
  absent:          'Absent',
  late:            'Late',
  todo:            'To Do',
  cancelled:       'Cancelled',
  low:             'Low',
  medium:          'Medium',
  high:            'High',
  urgent:          'Urgent',
}

export function formatStatus(status) {
  if (!status) return '—'
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// Status → badge CSS class
const STATUS_BADGE_CLASS = {
  new:            'badge-new',
  under_review:   'badge-review',
  approved:       'badge-approved',
  rejected:       'badge-rejected',
  draft:          'badge-draft',
  sent:           'badge-sent',
  accepted:       'badge-accepted',
  not_started:    'badge-pending',
  in_progress:    'badge-in-progress',
  on_hold:        'badge-pending',
  completed:      'badge-completed',
  unpaid:         'badge-unpaid',
  partially_paid: 'badge-pending',
  paid:           'badge-paid',
  overdue:        'badge-overdue',
  present:        'badge-present',
  absent:         'badge-absent',
  late:           'badge-late',
}

export function statusBadgeClass(status) {
  return STATUS_BADGE_CLASS[status] ?? 'badge-draft'
}

export function truncate(str, maxLen = 60) {
  if (!str) return ''
  return str.length > maxLen ? str.slice(0, maxLen) + '…' : str
}

export function initials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('')
}
