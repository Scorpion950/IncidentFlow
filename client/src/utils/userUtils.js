import {
  validateEmailField,
  validateNameField,
  validateRegistrationPassword,
} from './authValidation.js'
import { ISSUE_CATEGORIES } from './ticketConstants.js'

export const USER_ROLES = Object.freeze(['user', 'developer', 'admin'])

export const DEVELOPER_SPECIALIZATIONS = ISSUE_CATEGORIES

export const TEAM_LIMIT_OPTIONS = Object.freeze([10, 20, 50])

export const TEAM_DIRECTORY_TABS = Object.freeze([
  { id: 'all', label: 'All accounts', role: '' },
  { id: 'developer', label: 'Developers', role: 'developer' },
  { id: 'user', label: 'Regular users', role: 'user' },
])

export function formatRoleLabel(role) {
  if (role === 'admin') return 'Admin'
  if (role === 'developer') return 'Developer'
  return 'User'
}

export function getRoleBadgeClass(role) {
  if (role === 'admin') {
    return 'bg-[var(--color-plum)] text-[var(--color-cream)]'
  }
  if (role === 'developer') {
    return 'bg-[var(--color-emerald)]/12 text-[var(--color-emerald)]'
  }
  return 'border border-[var(--color-border-strong)] bg-[var(--color-cream)] text-[var(--color-plum-soft)]'
}

export function getAccountStatusBadgeClass(isActive) {
  if (isActive) {
    return 'bg-[var(--color-emerald)] text-white'
  }
  return 'bg-[#F6D5D9] text-[#7D1429]'
}

export function getInitials(name) {
  const cleaned = typeof name === 'string' ? name.trim() : ''
  if (!cleaned) return 'IF'

  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function getDefaultTeamFilters() {
  return {
    tab: 'all',
    search: '',
    role: '',
    specialization: '',
    isActive: '',
    page: 1,
    limit: 10,
  }
}

export function parseTeamFiltersFromSearchParams(searchParams) {
  const rawRole = searchParams.get('role') || ''
  const role = USER_ROLES.includes(rawRole) ? rawRole : ''

  let tab = 'all'
  if (role === 'developer') tab = 'developer'
  if (role === 'user') tab = 'user'

  const rawSpec = searchParams.get('specialization') || ''
  const specialization =
    role === 'user' || !DEVELOPER_SPECIALIZATIONS.includes(rawSpec)
      ? ''
      : rawSpec

  const rawActive = searchParams.get('isActive') || ''
  const isActive =
    rawActive === 'true' || rawActive === 'false' ? rawActive : ''

  const rawPage = searchParams.get('page') || '1'
  const parsedPage = /^\d+$/.test(rawPage) ? Number.parseInt(rawPage, 10) : 1
  const page = parsedPage >= 1 ? parsedPage : 1

  return {
    tab,
    search: searchParams.get('search') || '',
    role,
    specialization,
    isActive,
    page,
    limit: 10,
  }
}

export function buildTeamUrlSearchParams(filters) {
  const params = new URLSearchParams()

  const trimmedSearch = (filters.search || '').trim()
  if (trimmedSearch) {
    params.set('search', trimmedSearch)
  }

  if (filters.role) {
    params.set('role', filters.role)
  }

  if (filters.role !== 'user' && filters.specialization) {
    params.set('specialization', filters.specialization)
  }

  if (filters.isActive === 'true' || filters.isActive === 'false') {
    params.set('isActive', filters.isActive)
  }

  if (filters.page > 1) {
    params.set('page', String(filters.page))
  }

  return params
}

export function hasActiveTeamFilters(filters) {
  return Boolean(
    (filters.search || '').trim() ||
      filters.role ||
      filters.specialization ||
      filters.isActive,
  )
}

export function validateAddDeveloperForm({
  name,
  email,
  password,
  confirmPassword,
  specialization,
}) {
  const errors = {}

  const nameError = validateNameField(name)
  if (nameError) {
    errors.name = nameError
  }

  const emailError = validateEmailField(email)
  if (emailError) {
    errors.email = emailError
  }

  const passwordError = validateRegistrationPassword(password)
  if (passwordError) {
    errors.password = passwordError
  }

  if (typeof confirmPassword !== 'string' || confirmPassword.length === 0) {
    errors.confirmPassword = 'Please confirm the initial password'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match'
  }

  if (
    typeof specialization !== 'string' ||
    !DEVELOPER_SPECIALIZATIONS.includes(specialization)
  ) {
    errors.specialization = 'Please select a developer specialization'
  }

  return errors
}

export function getAdminAccountManagementState(actorUser, targetUser) {
  if (!targetUser) {
    return {
      isSelf: false,
      targetIsAdmin: false,
      isDeveloper: false,
      hasActiveWorkload: false,
      canEditSpecialization: false,
      canToggleStatus: false,
      deactivationBlockedByWorkload: false,
      restrictionReason: '',
    }
  }

  const isSelf = Boolean(
    actorUser?.id && String(actorUser.id) === String(targetUser.id),
  )
  const targetIsAdmin = targetUser.role === 'admin'
  const isDeveloper = targetUser.role === 'developer'
  const activeCount = Number(targetUser.activeTicketCount) || 0
  const hasActiveWorkload = isDeveloper && activeCount > 0

  if (isSelf) {
    return {
      isSelf: true,
      targetIsAdmin,
      isDeveloper,
      hasActiveWorkload,
      canEditSpecialization: false,
      canToggleStatus: false,
      deactivationBlockedByWorkload: false,
      restrictionReason:
        'Administrators cannot modify or deactivate their own account from Team management.',
    }
  }

  if (targetIsAdmin) {
    return {
      isSelf: false,
      targetIsAdmin: true,
      isDeveloper,
      hasActiveWorkload,
      canEditSpecialization: false,
      canToggleStatus: false,
      deactivationBlockedByWorkload: false,
      restrictionReason:
        'Administrator accounts cannot be modified through ordinary team management controls.',
    }
  }

  const deactivationBlockedByWorkload =
    targetUser.isActive && isDeveloper && hasActiveWorkload

  return {
    isSelf: false,
    targetIsAdmin: false,
    isDeveloper,
    hasActiveWorkload,
    canEditSpecialization: isDeveloper,
    canToggleStatus: !deactivationBlockedByWorkload,
    deactivationBlockedByWorkload,
    restrictionReason: deactivationBlockedByWorkload
      ? `This developer currently has ${activeCount} active assigned ${
          activeCount === 1 ? 'incident' : 'incidents'
        }. Reassign Open, In Progress, or Reopened work before deactivating.`
      : '',
  }
}
