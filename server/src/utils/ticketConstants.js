import { DEVELOPER_SPECIALIZATIONS } from '../models/User.js'

export const TICKET_PRIORITIES = Object.freeze([
  'Low',
  'Medium',
  'High',
  'Critical',
])

export const PRIORITY_SEVERITY_RANK = Object.freeze({
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
})

export const SLA_HOURS_BY_PRIORITY = Object.freeze({
  Critical: 2,
  High: 8,
  Medium: 24,
  Low: 48,
})

export const SLA_STATES = Object.freeze([
  'On Track',
  'At Risk',
  'Breached',
  'Met',
])

export const SLA_AT_RISK_THRESHOLD = 0.75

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

export const ISSUE_CATEGORIES = DEVELOPER_SPECIALIZATIONS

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

export const ACTIVE_ASSIGNED_STATUSES = Object.freeze([
  'Open',
  'In Progress',
  'Reopened',
])

export const COMMENT_VISIBILITIES = Object.freeze(['public', 'internal'])

export const ACTIVITY_ACTIONS = Object.freeze([
  'ticket_created',
  'ticket_edited',
  'developer_assigned',
  'developer_reassigned',
  'assignment_removed',
  'priority_changed',
  'category_changed',
  'investigation_started',
  'public_comment_added',
  'internal_note_added',
  'incident_resolved',
  'incident_closed',
  'incident_reopened',
])
