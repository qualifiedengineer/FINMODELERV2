/**
 * Express Middleware for Request/Response Logging
 * Automatically captures all API calls including the generate button requests
 */

import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger'

interface RequestWithStartTime extends Request {
  startTime?: number
}

export function loggingMiddleware(req: RequestWithStartTime, res: Response, next: NextFunction) {
  // Record start time
  req.startTime = Date.now()

  // Log the incoming request
  logger.logRequest(req, req.startTime)

  // Capture the original res.json and res.send methods
  const originalJson = res.json
  const originalSend = res.send

  // Override res.json to capture response data
  res.json = function(body: any) {
    logger.logResponse(req, res, body, req.startTime || Date.now())
    return originalJson.call(this, body)
  }

  // Override res.send to capture response data
  res.send = function(body: any) {
    // Try to parse JSON, otherwise log as string
    let responseBody = body
    try {
      if (typeof body === 'string') {
        responseBody = JSON.parse(body)
      }
    } catch {
      // Keep as string if not JSON
    }
    
    logger.logResponse(req, res, responseBody, req.startTime || Date.now())
    return originalSend.call(this, body)
  }

  // Handle errors
  const originalNext = next
  next = function(error?: any) {
    if (error) {
      logger.logError(req, error, req.startTime || Date.now())
    }
    return originalNext(error)
  }

  next()
}

// Specific middleware for AI-related routes
export function aiLoggingMiddleware(req: RequestWithStartTime, res: Response, next: NextFunction) {
  req.startTime = Date.now()

  // Enhanced logging for AI routes
  console.log(`🤖 AI Request: ${req.method} ${req.originalUrl}`)
  console.log(`📝 Request Body:`, JSON.stringify(req.body, null, 2))

  // Log the request with AI-specific context
  logger.logRequest(req, req.startTime)

  // Capture response for AI routes
  const originalJson = res.json
  res.json = function(body: any) {
    console.log(`🤖 AI Response:`, JSON.stringify(body, null, 2))
    logger.logResponse(req, res, body, req.startTime || Date.now())
    return originalJson.call(this, body)
  }

  next()
}