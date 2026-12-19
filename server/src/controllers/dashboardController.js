import { getDashboardDataForUser } from '../services/dashboardService.js'
import { validateDashboardQuery } from '../utils/dashboardUtils.js'

export async function getDashboard(req, res, next) {
  try {
    const { data, error } = validateDashboardQuery(req.query)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const dashboard = await getDashboardDataForUser(req.user, {
      rangeDays: data.rangeDays,
    })

    return res.status(200).json({
      success: true,
      dashboard,
    })
  } catch (err) {
    return next(err)
  }
}
