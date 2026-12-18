export const TICKET_PRIORITIES = Object.freeze([
  'Low',
  'Medium',
  'High',
  'Critical',
])

export const TICKET_STATUSES = Object.freeze([
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
])

export const TICKET_MODULES = Object.freeze([
  'Authentication',
  'Payment Gateway',
  'Dashboard',
  'User Management',
  'Notifications',
  'Database',
  'API Services',
  'Infrastructure',
  'General',
  'Other',
])

export const ISSUE_CATEGORIES = Object.freeze([
  'Frontend',
  'Backend',
  'Database',
  'DevOps',
  'Payment Integration',
  'Full Stack',
])

export const TICKET_ENVIRONMENTS = Object.freeze([
  'Development',
  'Testing',
  'Production',
])

export const TICKET_FIELD_LIMITS = Object.freeze({
  TITLE_MIN: 3,
  TITLE_MAX: 150,
  DESCRIPTION_MIN: 5,
  DESCRIPTION_MAX: 5000,
  TECHNICAL_DETAILS_MAX: 10000,
  STEPS_MAX: 5000,
  ROOT_CAUSE_MIN: 3,
  ROOT_CAUSE_MAX: 2000,
  RESOLUTION_NOTES_MIN: 3,
  RESOLUTION_NOTES_MAX: 3000,
  REOPEN_REASON_MIN: 3,
  REOPEN_REASON_MAX: 1000,
  COMMENT_MIN: 1,
  COMMENT_MAX: 2000,
})

export const SLA_STATES = Object.freeze([
  'On Track',
  'At Risk',
  'Breached',
  'Met',
])

export const SLA_AT_RISK_THRESHOLD = 0.75

export const ASSIGNMENT_STATUS_OPTIONS = Object.freeze([
  { value: 'assigned', label: 'Assigned' },
  { value: 'unassigned', label: 'Unassigned' },
])

export const TICKET_SORT_OPTIONS = Object.freeze([
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority_desc', label: 'Priority: High to Low' },
  { value: 'priority_asc', label: 'Priority: Low to High' },
])

export function getPriorityBadgeClass(priority) {
  if (priority === 'Critical') {
    return 'bg-[#F6D5D9] text-[#7D1429]'
  }
  if (priority === 'High') {
    return 'bg-[var(--color-peach)] text-[var(--color-plum)]'
  }
  if (priority === 'Medium') {
    return 'bg-[var(--color-butter)] text-[var(--color-plum)]'
  }
  return 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum-soft)]'
}

export function getStatusBadgeClass(status) {
  if (status === 'Resolved' || status === 'Closed') {
    return 'bg-[var(--color-emerald)]/12 text-[var(--color-emerald)]'
  }
  if (status === 'In Progress') {
    return 'bg-[var(--color-butter)] text-[var(--color-plum)]'
  }
  if (status === 'Reopened') {
    return 'bg-[#F6D5D9] text-[#7D1429]'
  }
  return 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum)]'
}

export function getSlaBadgeClass(state) {
  if (state === 'Met') {
    return 'bg-[var(--color-emerald)]/12 text-[var(--color-emerald)]'
  }
  if (state === 'Breached') {
    return 'bg-[#F6D5D9] text-[#7D1429]'
  }
  if (state === 'At Risk') {
    return 'bg-[var(--color-butter)] text-[var(--color-plum)]'
  }
  return 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum-soft)]'
}
