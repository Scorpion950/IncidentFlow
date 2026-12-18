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
