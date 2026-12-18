export function buildRecommendationReason({
  specialization,
  activeTicketCount,
  specializationMatch,
  suspectedIssueCategory,
}) {
  const ticketLabel = activeTicketCount === 1 ? 'ticket' : 'tickets'

  if (specializationMatch) {
    return `Matches ${specialization} category with ${activeTicketCount} active ${ticketLabel}`
  }

  if (suspectedIssueCategory) {
    return `${specialization} developer with ${activeTicketCount} active ${ticketLabel} (fallback for ${suspectedIssueCategory})`
  }

  return `${specialization} developer with ${activeTicketCount} active ${ticketLabel}`
}

export function rankDeveloperRecommendations({
  developers,
  workloadByDevId,
  suspectedIssueCategory = null,
}) {
  const eligible = developers.filter(
    (dev) => dev.role === 'developer' && dev.isActive === true,
  )

  const scored = eligible.map((dev) => {
    const idStr = String(dev._id ?? dev.id)
    const activeTicketCount = workloadByDevId.get(idStr) ?? 0
    const specializationMatch = Boolean(
      suspectedIssueCategory && dev.specialization === suspectedIssueCategory,
    )

    return {
      id: dev._id ?? dev.id,
      name: dev.name,
      specialization: dev.specialization,
      activeTicketCount,
      specializationMatch,
      reason: buildRecommendationReason({
        specialization: dev.specialization,
        activeTicketCount,
        specializationMatch,
        suspectedIssueCategory,
      }),
    }
  })

  scored.sort((a, b) => {
    if (a.specializationMatch !== b.specializationMatch) {
      return a.specializationMatch ? -1 : 1
    }

    if (a.activeTicketCount !== b.activeTicketCount) {
      return a.activeTicketCount - b.activeTicketCount
    }

    const nameDiff = a.name
      .toLowerCase()
      .localeCompare(b.name.toLowerCase(), 'en')
    if (nameDiff !== 0) {
      return nameDiff
    }

    return String(a.id).localeCompare(String(b.id))
  })

  return scored
}
