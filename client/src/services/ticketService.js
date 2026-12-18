import { apiRequest } from './apiClient'

export async function fetchRecentTickets({
  reportedByMe = false,
  assignedToMe = false,
  limit = 5,
  sort = 'newest',
  signal,
} = {}) {
  const params = new URLSearchParams({
    sort,
    limit: String(limit),
  })

  if (reportedByMe) {
    params.set('reportedByMe', 'true')
  }

  if (assignedToMe) {
    params.set('assignedToMe', 'true')
  }

  return apiRequest(`/tickets?${params.toString()}`, { signal })
}

export async function fetchTickets(query = {}, { signal } = {}) {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') {
      continue
    }
    params.set(key, String(value))
  }

  const queryString = params.toString()
  const path = queryString ? `/tickets?${queryString}` : '/tickets'
  return apiRequest(path, { signal })
}

export async function fetchTicketById(ticketId, { signal } = {}) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}`, { signal })
}

export async function createTicketRequest(payload) {
  return apiRequest('/tickets', {
    method: 'POST',
    body: payload,
  })
}

export async function updateTicketRequest(ticketId, payload) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function fetchSimilarTickets(
  { title, affectedModule },
  { signal } = {},
) {
  const params = new URLSearchParams({
    title: title.trim(),
  })

  if (affectedModule) {
    params.set('affectedModule', affectedModule)
  }

  return apiRequest(`/tickets/similar?${params.toString()}`, { signal })
}

export async function searchActiveDevelopers(
  { search = '', page = 1, limit = 15 } = {},
  { signal } = {},
) {
  const params = new URLSearchParams({
    role: 'developer',
    isActive: 'true',
    page: String(page),
    limit: String(limit),
  })

  const trimmed = search.trim()
  if (trimmed) {
    params.set('search', trimmed)
  }

  return apiRequest(`/users?${params.toString()}`, { signal })
}

export async function fetchDeveloperOptions({ signal } = {}) {
  const data = await searchActiveDevelopers({ limit: 50 }, { signal })
  return Array.isArray(data?.users) ? data.users : []
}

export async function fetchTicketRecommendations(ticketId, { signal } = {}) {
  return apiRequest(
    `/tickets/${encodeURIComponent(ticketId)}/recommendations`,
    { signal },
  )
}

export async function updateTicketAssignmentRequest(
  ticketId,
  { assignedDeveloper, version },
) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}/assignment`, {
    method: 'PATCH',
    body: {
      assignedDeveloper,
      version: version ?? 0,
    },
  })
}

export async function updateTicketPriorityRequest(
  ticketId,
  { priority, version },
) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}/priority`, {
    method: 'PATCH',
    body: {
      priority,
      version: version ?? 0,
    },
  })
}

export async function updateTicketCategoryRequest(
  ticketId,
  { suspectedIssueCategory, version },
) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}/category`, {
    method: 'PATCH',
    body: {
      suspectedIssueCategory,
      version: version ?? 0,
    },
  })
}

export async function updateTicketStatusRequest(ticketId, payload) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}/status`, {
    method: 'PATCH',
    body: payload,
  })
}

export async function fetchTicketComments(
  ticketId,
  { page = 1, limit = 10, visibility = '', signal } = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  if (visibility === 'public' || visibility === 'internal') {
    params.set('visibility', visibility)
  }

  return apiRequest(
    `/tickets/${encodeURIComponent(ticketId)}/comments?${params.toString()}`,
    { signal },
  )
}

export async function createTicketComment(ticketId, payload) {
  return apiRequest(`/tickets/${encodeURIComponent(ticketId)}/comments`, {
    method: 'POST',
    body: payload,
  })
}

export async function fetchTicketActivities(
  ticketId,
  { page = 1, limit = 10, visibility = '', signal } = {},
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })

  if (visibility === 'public' || visibility === 'internal') {
    params.set('visibility', visibility)
  }

  return apiRequest(
    `/tickets/${encodeURIComponent(ticketId)}/activities?${params.toString()}`,
    { signal },
  )
}
