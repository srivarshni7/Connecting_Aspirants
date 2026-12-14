export const APP_NAME = 'Connecting Aspirants'

export const ROLES = {
  ADMIN:    'admin',
  EMPLOYEE: 'employee',
  CLIENT:   'client',
}

export const REQUEST_STATUS = {
  NEW:          'new',
  UNDER_REVIEW: 'under_review',
  APPROVED:     'approved',
  REJECTED:     'rejected',
}

export const QUOTATION_STATUS = {
  DRAFT:    'draft',
  SENT:     'sent',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
}

export const PROJECT_STATUS = {
  NOT_STARTED:  'not_started',
  IN_PROGRESS:  'in_progress',
  ON_HOLD:      'on_hold',
  COMPLETED:    'completed',
  REJECTED:     'rejected',
}

export const INVOICE_STATUS = {
  UNPAID:          'unpaid',
  PARTIALLY_PAID:  'partially_paid',
  PAID:            'paid',
  OVERDUE:         'overdue',
}

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT:  'absent',
  LATE:    'late',
}

export const TASK_STATUS = {
  TODO:        'todo',
  IN_PROGRESS: 'in_progress',
  COMPLETED:   'completed',
  CANCELLED:   'cancelled',
}

export const TASK_PRIORITY = {
  LOW:    'low',
  MEDIUM: 'medium',
  HIGH:   'high',
  URGENT: 'urgent',
}

export const SERVICE_CATEGORIES = [
  'Direct Marketing',
  'Web Design & Development',
  'SEO',
  'Graphic Design',
  'Meta Ads / Google Ads',
  'Operational Tasks',
]

export const DEPARTMENT_SLUGS = {
  DIRECT_MARKETING: 'direct_marketing',
  WEB_DEVELOPMENT:  'web_development',
  SEO:              'seo',
  GRAPHIC_DESIGN:   'graphic_design',
  DIGITAL_MARKETING:'digital_marketing',
  OPERATIONS:       'operations',
}

export const SERVICE_TO_DEPT = {
  'Direct Marketing':        'direct_marketing',
  'Web Design & Development':'web_development',
  'SEO':                     'seo',
  'Graphic Design':          'graphic_design',
  'Meta Ads / Google Ads':   'digital_marketing',
  'Operational Tasks':       'operations',
}

export const PAGINATION_DEFAULT = 20
