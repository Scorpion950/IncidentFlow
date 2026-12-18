import { getDatabaseStatus } from '../config/db.js'

export function getHealth(req, res) {
  const database = getDatabaseStatus()

  if (database !== 'connected') {
    return res.status(503).json({
      success: false,
      message: 'IncidentFlow API is unavailable',
      database,
    })
  }

  return res.status(200).json({
    success: true,
    message: 'IncidentFlow API is running',
    database: 'connected',
  })
}
