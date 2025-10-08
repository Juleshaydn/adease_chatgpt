/**
 * Global error handling middleware
 */
import { Request, Response, NextFunction } from 'express';
import logger, { logError } from '../utils/logger';

export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  logError(error, {
    method: req.method,
    path: req.path,
    body: req.body,
  });

  // Check for specific error types
  if (error.message.includes('token')) {
    res.status(401).json({
      success: false,
      error: error.message,
      code: 'TOKEN_ERROR',
    });
    return;
  }

  if (error.message.includes('permission')) {
    res.status(403).json({
      success: false,
      error: error.message,
      code: 'PERMISSION_ERROR',
    });
    return;
  }

  if (error.message.includes('not found')) {
    res.status(404).json({
      success: false,
      error: error.message,
      code: 'NOT_FOUND',
    });
    return;
  }

  // Default error response
  res.status(500).json({
    success: false,
    error: 'An internal error occurred',
    message: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
}

export function notFoundHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
  });
}

