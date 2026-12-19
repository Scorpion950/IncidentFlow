import {
  SLA_STATES,
  TICKET_MODULES,
  TICKET_PRIORITIES,
  TICKET_SORT_OPTIONS,
  TICKET_STATUSES,
} from './ticketConstants.js'

export const DEFAULT_TICKET_LIMIT = 10

const VALID_SORT_VALUES = new Set(TICKET_SORT_OPTIONS.map((opt) => opt.value))
const VALID_ASSIGNMENT_VALUES = new Set(['assigned', 'unassigned'])
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/

export function getDefaultTicketFilters(userRole) {
  return {
    tab: userRole === 'developer' ? 'reported' : '',
    search: '',
    status: '',
    activeOnly: false,
    priority: '',
    affectedModule: '',
    assignmentStatus: '',
    slaState: '',
    assignedDeveloper: '',
    sort: 'newest',
    page: 1,
    limit: DEFAULT_TICKET_LIMIT,
  }
}

export function parseTicketFiltersFromSearchParams(searchParams, userRole) {
  const defaults = getDefaultTicketFilters(userRole)

  const rawView = searchParams.get('view')
  const tab =
    userRole === 'developer'
      ? rawView === 'assigned'
        ? 'assigned'
        : 'reported'
      : ''

  const search = searchParams.get('search') || ''

  const rawStatus = searchParams.get('status') || ''
  const status = TICKET_STATUSES.includes(rawStatus) ? rawStatus : ''
  const activeOnly = !status && searchParams.get('activeOnly') === 'true'

  const rawPriority = searchParams.get('priority') || ''
  const priority = TICKET_PRIORITIES.includes(rawPriority) ? rawPriority : ''

  const rawModule = searchParams.get('affectedModule') || ''
  const affectedModule = TICKET_MODULES.includes(rawModule) ? rawModule : ''

  const rawAssignment = searchParams.get('assignmentStatus') || ''
  const assignmentStatus = VALID_ASSIGNMENT_VALUES.has(rawAssignment)
    ? rawAssignment
    : ''

  const rawSla = searchParams.get('slaState') || ''
  const slaState = SLA_STATES.includes(rawSla) ? rawSla : ''

  const rawDev = searchParams.get('assignedDeveloper') || ''
  const assignedDeveloper =
    userRole === 'admin' &&
    assignmentStatus !== 'unassigned' &&
    OBJECT_ID_REGEX.test(rawDev)
      ? rawDev
      : ''

  const rawSort = searchParams.get('sort') || 'newest'
  const sort = VALID_SORT_VALUES.has(rawSort) ? rawSort : 'newest'

  const rawPage = searchParams.get('page') || '1'
  const parsedPage = /^\d+$/.test(rawPage) ? Number.parseInt(rawPage, 10) : 1
  const page = parsedPage >= 1 ? parsedPage : 1

  return {
    ...defaults,
    tab,
    search,
    status,
    activeOnly,
    priority,
    affectedModule,
    assignmentStatus,
    slaState,
    assignedDeveloper,
    sort,
    page,
  }
}

export function buildUrlSearchParamsFromFilters(filters, userRole) {
  const params = new URLSearchParams()

  if (userRole === 'developer' && filters.tab === 'assigned') {
    params.set('view', 'assigned')
  }

  const trimmedSearch = (filters.search || '').trim()
  if (trimmedSearch) {
    params.set('search', trimmedSearch)
  }

  if (filters.status) params.set('status', filters.status)
  if (!filters.status && filters.activeOnly) {
    params.set('activeOnly', 'true')
  }
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.affectedModule) {
    params.set('affectedModule', filters.affectedModule)
  }
  if (filters.assignmentStatus) {
    params.set('assignmentStatus', filters.assignmentStatus)
  }
  if (filters.slaState) params.set('slaState', filters.slaState)

  if (
    userRole === 'admin' &&
    filters.assignedDeveloper &&
    filters.assignmentStatus !== 'unassigned'
  ) {
    params.set('assignedDeveloper', filters.assignedDeveloper)
  }

  if (filters.sort && filters.sort !== 'newest') {
    params.set('sort', filters.sort)
  }

  if (filters.page > 1) {
    params.set('page', String(filters.page))
  }

  return params
}

export function buildApiQueryFromFilters(filters, userRole) {
  const query = {
    sort: filters.sort || 'newest',
    page: filters.page || 1,
    limit: filters.limit || DEFAULT_TICKET_LIMIT,
  }

  const trimmedSearch = (filters.search || '').trim()
  if (trimmedSearch) {
    query.search = trimmedSearch
  }

  if (filters.status) query.status = filters.status
  if (!filters.status && filters.activeOnly) {
    query.activeOnly = 'true'
  }
  if (filters.priority) query.priority = filters.priority
  if (filters.affectedModule) query.affectedModule = filters.affectedModule
  if (filters.assignmentStatus) {
    query.assignmentStatus = filters.assignmentStatus
  }
  if (filters.slaState) query.slaState = filters.slaState

  if (userRole === 'admin' && filters.assignedDeveloper) {
    query.assignedDeveloper = filters.assignedDeveloper
  }

  if (userRole === 'developer') {
    if (filters.tab === 'assigned') {
      query.assignedToMe = true
    } else {
      query.reportedByMe = true
    }
  }

  return query
}

export function hasActiveTicketFilters(filters, userRole) {
  return Boolean(
    (filters.search || '').trim() ||
      filters.status ||
      filters.activeOnly ||
      filters.priority ||
      filters.affectedModule ||
      filters.assignmentStatus ||
      filters.slaState ||
      (userRole === 'admin' && filters.assignedDeveloper),
  )
}
