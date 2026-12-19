import { apiRequest } from './apiClient'

export async function fetchDashboardData({ range = 7, signal } = {}) {
  const normalizedRange = range === 30 || range === '30' ? 30 : 7
  const data = await apiRequest(`/dashboard?range=${normalizedRange}`, {
    signal,
  })
  return data?.dashboard ?? null
}
