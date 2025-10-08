/**
 * Authentication routes
 */
import express, { Request, Response } from 'express';
import { getFacebookAuthService } from '../services/facebookAuth';
import logger from '../utils/logger';

const router = express.Router();
const authService = getFacebookAuthService();

/**
 * GET /auth/facebook
 * Initiate Facebook OAuth flow
 */
router.get('/facebook', (req: Request, res: Response) => {
  try {
    const sessionId = req.query.session_id as string | undefined;
    const { url, state } = authService.generateAuthUrl(sessionId);

    res.json({
      success: true,
      data: {
        authUrl: url,
        state: state,
      },
    });
  } catch (error: any) {
    logger.error('Error generating auth URL', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to generate authentication URL',
    });
  }
});

/**
 * GET /auth/facebook/callback
 * Handle Facebook OAuth callback
 */
router.get('/facebook/callback', async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    const state = req.query.state as string;
    const error = req.query.error as string;

    // Check for OAuth errors
    if (error) {
      logger.warn('OAuth error', { error, description: req.query.error_description });
      return res.redirect(
        `${req.query.redirect_uri || '/'}?error=${encodeURIComponent(error)}`
      );
    }

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        error: 'Missing code or state parameter',
      });
    }

    // Complete OAuth flow
    const user = await authService.completeOAuthFlow(code, state);

    // Redirect to success page with userId
    res.redirect(`/onboarding/success?userId=${encodeURIComponent(user.id)}&userName=${encodeURIComponent(user.name)}`);
  } catch (error: any) {
    logger.error('OAuth callback error', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message || 'Authentication failed',
    });
  }
});

/**
 * GET /auth/status
 * Check authentication status
 */
router.get('/status', async (req: Request, res: Response) => {
  try {
    const userId = req.query.user_id as string;

    if (!userId) {
      return res.json({
        success: true,
        authenticated: false,
      });
    }

    const { getDatabase } = require('../models/database');
    const db = getDatabase();
    const user = db.getUserById(userId);

    if (!user) {
      return res.json({
        success: true,
        authenticated: false,
      });
    }

    const isExpired = authService.isTokenExpired(user);

    res.json({
      success: true,
      authenticated: !isExpired,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      tokenExpired: isExpired,
    });
  } catch (error: any) {
    logger.error('Error checking auth status', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to check authentication status',
    });
  }
});

export default router;

