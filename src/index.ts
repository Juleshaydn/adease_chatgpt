/**
 * Main application entry point
 */
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import config from './config';
import logger from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { getDatabase } from './models/database';
// Removed MCP OAuth for now - will handle Facebook auth in tools

// Import routes
import authRoutes from './routes/auth';
import functionsRoutes from './routes/functions';
import mcpRoutes from './routes/mcp_v2'; // Using restructured MCP
import onboardingRoutes from './routes/onboarding';

// Initialize Express app
const app: Express = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
app.use(cors({
  origin: config.nodeEnv === 'production' 
    ? process.env.ALLOWED_ORIGINS?.split(',') || []
    : '*',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
app.use('/functions/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Note: Facebook OAuth is handled within tools, not via MCP OAuth
// Tools will prompt users to authenticate when needed

// Logging middleware
app.use(morgan('combined', {
  stream: {
    write: (message: string) => logger.info(message.trim()),
  },
}));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
  });
});

// API info endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'AdEase ChatGPT App',
    version: '1.0.0',
    description: 'Facebook Ads Management via ChatGPT',
    endpoints: {
      health: '/health',
      auth: '/auth/*',
      functions: '/functions/*',
      mcp: '/mcp',
      openapi: '/openapi.yaml',
    },
  });
});

// Serve OpenAPI specification
app.get('/openapi.yaml', (req: Request, res: Response) => {
  res.sendFile('openapi.yaml', { root: __dirname + '/../' });
});

// Serve static files (favicon, etc.) - prevents 404s that might cause delays
app.use(express.static('public'));

// Explicitly tell ChatGPT we don't support OAuth (prevents timeout)
app.get('/.well-known/oauth-protected-resource*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'OAuth not supported' });
});

app.get('/.well-known/oauth-authorization-server*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'OAuth not supported' });
});

app.get('/.well-known/openid-configuration*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'OAuth not supported' });
});

app.get('/mcp/.well-known/*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'OAuth not supported' });
});

// Mount routes
app.use('/onboarding', onboardingRoutes);
app.use('/auth', authRoutes);
app.use('/functions', functionsRoutes);
app.use('/mcp', mcpRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize database and start server
function startServer() {
  try {
    // Initialize database
    const db = getDatabase();
    logger.info('Database initialized successfully');

    // Cleanup expired OAuth states every hour
    setInterval(() => {
      db.cleanupExpiredOAuthStates();
    }, 3600000); // 1 hour

    // Start server
    const server = app.listen(config.port, () => {
      logger.info(`Server started`, {
        port: config.port,
        environment: config.nodeEnv,
        baseUrl: config.baseUrl,
      });
      
      console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   AdEase ChatGPT App - Facebook Ads Management           ║
║                                                           ║
║   Server running on: ${config.baseUrl.padEnd(32)} ║
║   Environment: ${config.nodeEnv.padEnd(38)} ║
║                                                           ║
║   Endpoints:                                              ║
║   - Health Check: ${(config.baseUrl + '/health').padEnd(34)} ║
║   - Auth: ${(config.baseUrl + '/auth').padEnd(42)} ║
║   - Functions: ${(config.baseUrl + '/functions').padEnd(37)} ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    const gracefulShutdown = () => {
      logger.info('Received shutdown signal, closing server gracefully...');
      
      server.close(() => {
        logger.info('HTTP server closed');
        db.close();
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

  } catch (error: any) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
}

// Start the server
if (require.main === module) {
  startServer();
}

export default app;

