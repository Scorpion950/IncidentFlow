import './config/env.js'
import cors from 'cors'
import express from 'express'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'
import healthRoutes from './routes/healthRoutes.js'

const app = express()

app.disable('x-powered-by')

app.use(
  cors({
    origin: process.env.CLIENT_URL?.trim() || false,
  }),
)
app.use(express.json())

app.use('/api/health', healthRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
