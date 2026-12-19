import { apiRequest } from './apiClient'

export async function fetchUsersList(
  {
    search = '',
    role = '',
    specialization = '',
    isActive = '',
    page = 1,
    limit = 10,
  } = {},
  { signal } = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  const trimmedSearch = typeof search === 'string' ? search.trim() : ''
  if (trimmedSearch) {
    params.set('search', trimmedSearch)
  }

  if (role) {
    params.set('role', role)
  }

  if (specialization && role !== 'user') {
    params.set('specialization', specialization)
  }

  if (isActive === 'true' || isActive === 'false') {
    params.set('isActive', isActive)
  }

  return apiRequest(`/users?${params.toString()}`, { signal })
}

export async function fetchUserDetails(userId, { signal } = {}) {
  return apiRequest(`/users/${encodeURIComponent(userId)}`, { signal })
}

export async function createDeveloperAccount({
  name,
  email,
  password,
  specialization,
}) {
  return apiRequest('/users', {
    method: 'POST',
    body: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      specialization,
    },
  })
}

export async function updateManagedUser(userId, payload) {
  return apiRequest(`/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function updateCurrentProfile({ name }) {
  return apiRequest('/auth/me', {
    method: 'PATCH',
    body: {
      name: name.trim(),
    },
  })
}
