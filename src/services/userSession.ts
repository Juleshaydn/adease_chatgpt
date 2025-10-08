/**
 * User Session Management for ChatGPT App SDK
 * Handles mapping ChatGPT user context to Facebook authenticated users
 */
import { getDatabase } from '../models/database';
import { getFacebookAuthService } from './facebookAuth';
import logger from '../utils/logger';
import { User } from '../types';

export interface ChatGPTUserContext {
  userId?: string;
  conversationId?: string;
  sessionId?: string;
}

export class UserSessionService {
  /**
   * Extract user context from MCP request headers
   */
  static extractUserContext(headers: any): ChatGPTUserContext {
    return {
      userId: headers['x-user-id'] as string,
      conversationId: headers['x-conversation-id'] as string,
      sessionId: headers['x-session-id'] as string,
    };
  }

  /**
   * Get authenticated user and their Facebook token
   */
  static async getAuthenticatedUser(
    context: ChatGPTUserContext
  ): Promise<{ user: User; accessToken: string } | null> {
    if (!context.userId) {
      return null;
    }

    const db = getDatabase();
    const user = db.getUserById(context.userId);

    if (!user) {
      logger.warn('User not found', { userId: context.userId });
      return null;
    }

    const authService = getFacebookAuthService();

    // Check if token is expired
    if (authService.isTokenExpired(user)) {
      logger.warn('User token expired', { userId: user.id });
      return null;
    }

    const accessToken = authService.getDecryptedToken(user);

    return { user, accessToken };
  }

  /**
   * Generate authentication instructions for unauthenticated users
   */
  static getAuthenticationInstructions(baseUrl: string): string {
    const authUrl = `${baseUrl}/auth/facebook`;

    return `🔐 **Facebook Authentication Required**

To use this tool, you need to connect your Facebook account first.

**How to authenticate:**

1. Click this link to authenticate with Facebook:
   ${authUrl}

2. You'll be redirected to Facebook to grant permissions

3. After authorizing, you'll receive a response with your **User ID**

4. Copy your User ID and tell me: "My user ID is [your-id]"

5. I'll remember it for the rest of our conversation!

**Note**: Your Facebook access token is securely encrypted and stored on our server. I never see your actual Facebook credentials.`;
  }

  /**
   * Format successful authentication message
   */
  static formatAuthSuccessMessage(user: User): string {
    return `✅ **Successfully Connected!**

Your Facebook account is now linked.

**Your Details:**
- Name: ${user.name}
- Email: ${user.email}
- User ID: \`${user.id}\`

**Important**: Save your User ID (\`${user.id}\`) - you'll need it when starting new conversations with this connector.

You can now use all Facebook Ads management tools! Try saying:
- "Show me my Facebook ad accounts"
- "Create a campaign for driving traffic"`;
  }

  /**
   * Format token expired message
   */
  static getTokenExpiredMessage(baseUrl: string): string {
    const authUrl = `${baseUrl}/auth/facebook`;

    return `⚠️ **Your Facebook access token has expired**

Your session has expired. Please re-authenticate to continue:

**Re-authenticate here**: ${authUrl}

After authenticating, you'll receive a new User ID.`;
  }
}

export default UserSessionService;

