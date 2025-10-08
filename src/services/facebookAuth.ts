/**
 * Facebook OAuth 2.0 authentication service
 */
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import config from '../config';
import { getDatabase } from '../models/database';
import { encrypt, decrypt, generateRandomString, calculateExpiryTimestamp } from '../utils/encryption';
import logger, { logFacebookApiCall, logFacebookApiError } from '../utils/logger';
import { User } from '../types';

export class FacebookAuthService {
  private db = getDatabase();

  /**
   * Generate OAuth authorization URL
   */
  generateAuthUrl(sessionId?: string): { url: string; state: string } {
    const state = generateRandomString(32);
    
    // Store state for CSRF protection
    this.db.createOAuthState(state, sessionId || null, 600); // 10 min expiry

    const params = new URLSearchParams({
      client_id: config.facebook.appId,
      redirect_uri: `${config.baseUrl}/auth/facebook/callback`,
      state: state,
      scope: config.facebook.scopes.join(','),
      response_type: 'code',
    });

    const url = `${config.facebook.oauthDialog}?${params.toString()}`;
    
    logger.info('Generated Facebook OAuth URL', { state, sessionId });
    return { url, state };
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, state: string): Promise<{
    accessToken: string;
    expiresIn: number;
    tokenType: string;
  }> {
    // Validate state (CSRF protection)
    const stateValidation = this.db.validateOAuthState(state);
    if (!stateValidation.valid) {
      throw new Error('Invalid or expired OAuth state');
    }

    // Clean up used state
    this.db.deleteOAuthState(state);

    logFacebookApiCall('/oauth/access_token', 'GET');

    try {
      const params = new URLSearchParams({
        client_id: config.facebook.appId,
        redirect_uri: `${config.baseUrl}/auth/facebook/callback`,
        client_secret: config.facebook.appSecret,
        code: code,
      });

      const response = await axios.get(
        `${config.facebook.oauthToken}?${params.toString()}`
      );

      const { access_token, expires_in, token_type } = response.data;

      if (!access_token) {
        throw new Error('No access token received from Facebook');
      }

      logger.info('Successfully exchanged code for token');

      return {
        accessToken: access_token,
        expiresIn: expires_in || 5184000, // Default 60 days
        tokenType: token_type || 'bearer',
      };
    } catch (error: any) {
      logFacebookApiError('/oauth/access_token', error);
      
      if (error.response?.data?.error) {
        throw new Error(
          `Facebook OAuth error: ${error.response.data.error.message}`
        );
      }
      
      throw new Error(`Token exchange failed: ${error.message}`);
    }
  }

  /**
   * Get user profile from Facebook
   */
  async getUserProfile(accessToken: string): Promise<{
    id: string;
    email: string;
    name: string;
  }> {
    logFacebookApiCall('/me', 'GET');

    try {
      const response = await axios.get(`${config.facebook.graphApi}/me`, {
        params: {
          fields: 'id,email,name',
          access_token: accessToken,
        },
      });

      const { id, email, name } = response.data;

      if (!id || !email) {
        throw new Error('Incomplete user profile data from Facebook');
      }

      logger.info('Retrieved user profile', { facebookUserId: id });

      return { id, email, name: name || email };
    } catch (error: any) {
      logFacebookApiError('/me', error);
      
      if (error.response?.data?.error) {
        throw new Error(
          `Facebook API error: ${error.response.data.error.message}`
        );
      }
      
      throw new Error(`Failed to get user profile: ${error.message}`);
    }
  }

  /**
   * Exchange short-lived token for long-lived token (60 days)
   */
  async exchangeForLongLivedToken(shortLivedToken: string): Promise<{
    accessToken: string;
    expiresIn: number;
  }> {
    logFacebookApiCall('/oauth/access_token (long-lived)', 'GET');

    try {
      const params = new URLSearchParams({
        grant_type: 'fb_exchange_token',
        client_id: config.facebook.appId,
        client_secret: config.facebook.appSecret,
        fb_exchange_token: shortLivedToken,
      });

      const response = await axios.get(
        `${config.facebook.oauthToken}?${params.toString()}`
      );

      const { access_token, expires_in } = response.data;

      logger.info('Exchanged for long-lived token', { expiresIn: expires_in });

      return {
        accessToken: access_token,
        expiresIn: expires_in || 5184000, // 60 days default
      };
    } catch (error: any) {
      logFacebookApiError('/oauth/access_token (long-lived)', error);
      
      // If exchange fails, return the original token
      logger.warn('Long-lived token exchange failed, using short-lived token');
      return {
        accessToken: shortLivedToken,
        expiresIn: 3600, // 1 hour default for short-lived
      };
    }
  }

  /**
   * Complete OAuth flow and create/update user
   */
  async completeOAuthFlow(code: string, state: string): Promise<User> {
    // Step 1: Exchange code for token
    const tokenData = await this.exchangeCodeForToken(code, state);

    // Step 2: Try to get long-lived token
    const longLivedToken = await this.exchangeForLongLivedToken(
      tokenData.accessToken
    );

    // Step 3: Get user profile
    const profile = await this.getUserProfile(longLivedToken.accessToken);

    // Step 4: Create or update user in database
    let user = this.db.getUserByFacebookId(profile.id);

    const encryptedToken = encrypt(longLivedToken.accessToken);
    const tokenExpiry = calculateExpiryTimestamp(longLivedToken.expiresIn);

    if (user) {
      // Update existing user
      this.db.updateUser(user.id, {
        email: profile.email,
        name: profile.name,
        accessToken: encryptedToken,
        tokenExpiry: tokenExpiry,
      });

      user = this.db.getUserById(user.id)!;
      logger.info('Updated existing user', { userId: user.id });
    } else {
      // Create new user
      user = {
        id: uuidv4(),
        facebookUserId: profile.id,
        email: profile.email,
        name: profile.name,
        accessToken: encryptedToken,
        tokenExpiry: tokenExpiry,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      this.db.createUser(user);
      logger.info('Created new user', { userId: user.id });
    }

    return user;
  }

  /**
   * Get decrypted access token for a user
   */
  getDecryptedToken(user: User): string {
    return decrypt(user.accessToken);
  }

  /**
   * Check if user's token is expired
   */
  isTokenExpired(user: User): boolean {
    return Date.now() >= user.tokenExpiry;
  }

  /**
   * Validate user's token with Facebook
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await axios.get(`${config.facebook.graphApi}/me`, {
        params: {
          access_token: accessToken,
        },
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Singleton instance
let authServiceInstance: FacebookAuthService | null = null;

export function getFacebookAuthService(): FacebookAuthService {
  if (!authServiceInstance) {
    authServiceInstance = new FacebookAuthService();
  }
  return authServiceInstance;
}

export default FacebookAuthService;

