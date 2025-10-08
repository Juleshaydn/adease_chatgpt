/**
 * Configuration management
 */
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

interface Config {
  // Server
  nodeEnv: string;
  port: number;
  host: string;
  baseUrl: string;

  // Facebook
  facebook: {
    appId: string;
    appSecret: string;
    apiVersion: string;
    scopes: string[];
    oauthDialog: string;
    oauthToken: string;
    graphApi: string;
  };

  // Security
  security: {
    encryptionKey: string;
    sessionSecret: string;
  };

  // Database
  database: {
    path: string;
  };

  // Logging
  logging: {
    level: string;
    file: string;
  };

  // Rate limiting
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };

  // OpenAI (optional)
  openai?: {
    apiKey: string;
  };
}

const config: Config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || 'localhost',
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',

  facebook: {
    appId: process.env.FACEBOOK_APP_ID || '',
    appSecret: process.env.FACEBOOK_APP_SECRET || '',
    apiVersion: process.env.FACEBOOK_API_VERSION || 'v20.0',
    scopes: (process.env.FACEBOOK_SCOPES || '').split(',').map(s => s.trim()),
    oauthDialog: process.env.FACEBOOK_OAUTH_DIALOG || 'https://www.facebook.com/v20.0/dialog/oauth',
    oauthToken: process.env.FACEBOOK_OAUTH_TOKEN || 'https://graph.facebook.com/oauth/access_token',
    graphApi: process.env.FACEBOOK_GRAPH_API || 'https://graph.facebook.com/v20.0',
  },

  security: {
    encryptionKey: process.env.ENCRYPTION_KEY || '',
    sessionSecret: process.env.SESSION_SECRET || '',
  },

  database: {
    path: process.env.DB_PATH || path.join(__dirname, '../../data/adease.json'),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || path.join(__dirname, '../../logs/app.log'),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
};

// Add OpenAI config if API key is provided
if (process.env.OPENAI_API_KEY) {
  config.openai = {
    apiKey: process.env.OPENAI_API_KEY,
  };
}

// Validation
function validateConfig(): void {
  const required = [
    'facebook.appId',
    'facebook.appSecret',
    'security.encryptionKey',
    'security.sessionSecret',
  ];

  for (const key of required) {
    const keys = key.split('.');
    let value: any = config;
    for (const k of keys) {
      value = value[k];
    }
    if (!value) {
      throw new Error(`Missing required configuration: ${key}`);
    }
  }

  // Validate encryption key length
  if (config.security.encryptionKey.length < 32) {
    throw new Error('ENCRYPTION_KEY must be at least 32 characters long');
  }
}

// Validate on load (only in production)
if (config.nodeEnv === 'production') {
  validateConfig();
}

export default config;

