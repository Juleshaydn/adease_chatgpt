/**
 * Authentication middleware
 */
import { Request, Response, NextFunction } from 'express';
import { getDatabase } from '../models/database';
import { getFacebookAuthService } from '../services/facebookAuth';
import logger from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: any;
  session?: any;
}

/**
 * Middleware to authenticate user from session or token
 */
export async function authenticateUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.headers['x-user-id'] as string;
    const sessionId = req.headers['x-session-id'] as string;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: 'Missing user ID',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const db = getDatabase();
    const user = db.getUserById(userId);

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User not found',
        code: 'USER_NOT_FOUND',
      });
      return;
    }

    // Check if token is expired
    const authService = getFacebookAuthService();
    if (authService.isTokenExpired(user)) {
      res.status(401).json({
        success: false,
        error: 'Access token expired. Please reconnect your Facebook account.',
        code: 'TOKEN_EXPIRED',
      });
      return;
    }

    // Attach user to request
    req.user = user;

    // Get or create session if sessionId provided
    if (sessionId) {
      let session = db.getSessionById(sessionId);
      if (!session) {
        // Create new session
        session = {
          id: sessionId,
          userId: user.id,
          conversationState: {
            step: 'initial',
            data: {},
          },
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        db.createSession(session);
      }
      req.session = session;
    }

    next();
  } catch (error: any) {
    logger.error('Authentication error', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Authentication failed',
    });
  }
}

/**
 * Optional authentication - doesn't fail if user is not authenticated
 */
export async function optionalAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const userId = req.headers['x-user-id'] as string;

  if (userId) {
    try {
      const db = getDatabase();
      const user = db.getUserById(userId);
      if (user) {
        req.user = user;
      }
    } catch (error) {
      // Silent fail for optional auth
    }
  }

  next();
}

