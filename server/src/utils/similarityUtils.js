const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'but',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'from',
  'as',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'have',
  'has',
  'had',
  'do',
  'does',
  'did',
  'will',
  'would',
  'could',
  'should',
  'may',
  'might',
  'can',
  'this',
  'that',
  'these',
  'those',
  'it',
  'its',
  'when',
  'while',
  'after',
  'before',
  'during',
  'not',
  'no',
  'into',
  'over',
  'under',
  'up',
  'down',
  'out',
  'all',
  'any',
  'some',
  'my',
  'our',
  'your',
  'their',
  'we',
  'you',
  'they',
])

export const MAX_SIMILAR_RESULTS = 5
export const MIN_QUERY_KEYWORDS = 2
export const MIN_SIMILARITY_PERCENTAGE = 25
export const SAME_MODULE_BOOST = 0.15

export function extractMeaningfulKeywords(text) {
  if (typeof text !== 'string') {
    return []
  }

  const normalized = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
  const tokens = normalized.split(/\s+/).filter(Boolean)

  const unique = []
  const seen = new Set()

  for (const token of tokens) {
    if (token.length < 2 || STOP_WORDS.has(token) || seen.has(token)) {
      continue
    }
    seen.add(token)
    unique.push(token)
  }

  return unique
}

export function findSimilarTickets({
  title,
  affectedModule = null,
  candidates = [],
  limit = MAX_SIMILAR_RESULTS,
}) {
  const queryKeywords = extractMeaningfulKeywords(title)
  if (queryKeywords.length < MIN_QUERY_KEYWORDS) {
    return []
  }

  const querySet = new Set(queryKeywords)
  const matches = []

  for (const candidate of candidates) {
    const candidateKeywords = extractMeaningfulKeywords(candidate.title)
    if (candidateKeywords.length === 0) {
      continue
    }

    let overlapCount = 0
    for (const kw of candidateKeywords) {
      if (querySet.has(kw)) {
        overlapCount += 1
      }
    }

    if (overlapCount === 0) {
      continue
    }

    const sameModule = Boolean(
      affectedModule && candidate.affectedModule === affectedModule,
    )

    if (overlapCount === 1 && queryKeywords.length >= 3 && !sameModule) {
      continue
    }

    const unionSize = querySet.size + candidateKeywords.length - overlapCount
    const jaccard = unionSize > 0 ? overlapCount / unionSize : 0
    const score = Math.min(1, jaccard + (sameModule ? SAME_MODULE_BOOST : 0))
    const similarityPercentage = Math.round(score * 100)

    if (similarityPercentage < MIN_SIMILARITY_PERCENTAGE) {
      continue
    }

    matches.push({
      id: candidate._id ?? candidate.id,
      reference: candidate.reference,
      title: candidate.title,
      affectedModule: candidate.affectedModule,
      status: candidate.status,
      similarityPercentage,
      _sameModule: sameModule,
      _overlapCount: overlapCount,
      _createdAt: candidate.createdAt ? new Date(candidate.createdAt).getTime() : 0,
    })
  }

  matches.sort((a, b) => {
    if (b.similarityPercentage !== a.similarityPercentage) {
      return b.similarityPercentage - a.similarityPercentage
    }
    if (a._sameModule !== b._sameModule) {
      return a._sameModule ? -1 : 1
    }
    if (b._overlapCount !== a._overlapCount) {
      return b._overlapCount - a._overlapCount
    }
    return b._createdAt - a._createdAt
  })

  return matches.slice(0, limit).map(
    ({ _sameModule, _overlapCount, _createdAt, ...summary }) => summary,
  )
}
