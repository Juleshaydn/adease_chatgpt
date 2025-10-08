# AdEase ChatGPT App - Facebook Ads Management

A ChatGPT App built with the OpenAI Apps SDK that enables users to create and manage Facebook advertising campaigns, ad sets, and creatives directly through conversational AI.

## 🚀 Features

- **Facebook OAuth Integration** - Secure user authentication with Facebook
- **Campaign Management** - Create campaigns with various objectives
- **Ad Set Creation** - Configure targeting, budgets, and optimization
- **Creative Management** - Upload images and create ad creatives
- **Ad Creation** - Attach creatives to ad sets
- **Performance Insights** - View campaign metrics and analytics
- **Status Management** - Pause, activate, or delete campaigns/ad sets/ads

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Facebook Business App with Marketing API access
- Facebook App ID and Secret
- Access to Facebook ad accounts

## 🔧 Installation

### 1. Clone and Install Dependencies

```bash
cd /path/to/adease_chatgpt
npm install
```

### 2. Configure Environment Variables

The `.env` file has been created with your Facebook App credentials. **Important security notes:**

- ✅ `FACEBOOK_APP_ID` and `FACEBOOK_APP_SECRET` are configured
- ⚠️ **CHANGE** `ENCRYPTION_KEY` to a secure 32+ character random string in production
- ⚠️ **CHANGE** `SESSION_SECRET` to a secure random string in production
- ⚠️ Update `BASE_URL` to your production domain when deploying

### 3. Build the Project

```bash
npm run build
```

### 4. Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

## 📚 API Endpoints

### Authentication

- `GET /auth/facebook` - Generate Facebook OAuth URL
- `GET /auth/facebook/callback` - OAuth callback handler
- `GET /auth/status` - Check authentication status

### Function Endpoints (ChatGPT App)

All function endpoints require authentication via `X-User-Id` header.

- `POST /functions/connect_facebook` - Initiate Facebook connection
- `POST /functions/list_ad_accounts` - List user's ad accounts
- `POST /functions/create_campaign` - Create new campaign
- `POST /functions/create_adset` - Create new ad set
- `POST /functions/upload_image` - Upload image for creative
- `POST /functions/create_creative` - Create ad creative
- `POST /functions/create_ad` - Create ad
- `POST /functions/get_insights` - Get performance insights
- `POST /functions/update_status` - Update object status
- `POST /functions/get_pages` - Get user's Facebook pages

### Utility Endpoints

- `GET /health` - Health check
- `GET /` - API information

## 🔐 Security Features

1. **Token Encryption** - User access tokens are encrypted using AES
2. **CSRF Protection** - OAuth state validation
3. **Rate Limiting** - Prevents API abuse
4. **Helmet.js** - Security headers
5. **CORS Configuration** - Configurable origins
6. **Input Validation** - Parameter validation on all endpoints

## 📊 Database Schema

The app uses SQLite with the following tables:

- `users` - User profiles and encrypted tokens
- `sessions` - Conversation state management
- `ad_accounts` - Cached ad account information
- `oauth_states` - CSRF tokens for OAuth flow

## 🎯 Usage Flow

### 1. User Authentication

```
User → ChatGPT → /functions/connect_facebook
                 ↓
                 Returns OAuth URL
                 ↓
User clicks URL → Facebook → Grants permissions
                 ↓
                 Redirects to /auth/facebook/callback
                 ↓
                 Creates user + stores encrypted token
```

### 2. Creating a Campaign

```
User: "Create a Facebook ad campaign"
  ↓
ChatGPT calls:
  1. /functions/list_ad_accounts (user selects account)
  2. /functions/create_campaign (with name, objective)
  3. /functions/create_adset (with targeting, budget)
  4. /functions/get_pages (user selects page)
  5. /functions/upload_image (if image URL provided)
  6. /functions/create_creative (with copy, image)
  7. /functions/create_ad (attaches creative to ad set)
  ↓
Success! Campaign created
```

## 🔨 Development

### Project Structure

```
adease_chatgpt/
├── src/
│   ├── config/           # Configuration management
│   ├── middleware/       # Express middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic (Facebook OAuth, Marketing API)
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utilities (logger, encryption)
│   └── index.ts         # Main application entry
├── data/                # SQLite database
├── logs/                # Application logs
├── chatgpt-app.json     # ChatGPT App configuration
├── package.json
├── tsconfig.json
└── .env                 # Environment variables
```

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

### Adding New Functions

1. Add function definition in `chatgpt-app.json`
2. Create route handler in `src/routes/functions.ts`
3. Implement business logic in appropriate service
4. Update TypeScript types in `src/types/index.ts`

## 🚀 Deployment

### Production Checklist

- [ ] Update `NODE_ENV=production` in `.env`
- [ ] Generate secure `ENCRYPTION_KEY` (32+ characters)
- [ ] Generate secure `SESSION_SECRET`
- [ ] Update `BASE_URL` to production domain
- [ ] Configure `ALLOWED_ORIGINS` for CORS
- [ ] Set up HTTPS/TLS certificates
- [ ] Configure Facebook App redirect URIs
- [ ] Set up monitoring and logging
- [ ] Configure database backups

### Deployment Options

#### Option 1: Traditional VPS (AWS, DigitalOcean, etc.)

```bash
# Clone repository
git clone <repo-url>
cd adease_chatgpt

# Install dependencies
npm install

# Build
npm run build

# Set up environment
cp .env.example .env
# Edit .env with production values

# Start with PM2
pm2 start dist/index.js --name adease-chatgpt
pm2 save
```

#### Option 2: Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t adease-chatgpt .
docker run -p 3000:3000 --env-file .env adease-chatgpt
```

#### Option 3: Serverless (AWS Lambda, Google Cloud Functions)

The app can be adapted for serverless deployment using frameworks like:
- Serverless Framework
- AWS SAM
- Google Cloud Functions

## 🔍 Monitoring & Debugging

### Logs

Logs are stored in `logs/` directory:
- `app.log` - All application logs
- `error.log` - Error logs only

### Health Check

```bash
curl http://localhost:3000/health
```

### Testing Facebook API Calls

Use Facebook's Graph API Explorer:
https://developers.facebook.com/tools/explorer/

### Common Issues

#### 1. "Invalid or expired access token"
- User needs to reconnect their Facebook account
- Token has expired (60-day expiration)

#### 2. "Missing permissions"
- Verify Facebook App has required permissions approved
- Check scopes in Facebook App settings

#### 3. "Rate limit exceeded"
- Facebook API has rate limits
- Implement exponential backoff
- Reduce frequency of API calls

## 📖 Facebook Marketing API Documentation

Key resources:
- [Marketing API Overview](https://developers.facebook.com/docs/marketing-apis)
- [Campaign Structure](https://developers.facebook.com/docs/marketing-api/buying-api)
- [OAuth Documentation](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow)
- [Ad Creative Specs](https://developers.facebook.com/docs/marketing-api/creative)

## 🤝 ChatGPT App SDK Integration

The `chatgpt-app.json` file defines:
- Function schemas
- OAuth configuration
- API endpoints
- Parameter validation

To integrate with ChatGPT:
1. Register your app in OpenAI Platform
2. Upload `chatgpt-app.json`
3. Configure OAuth settings
4. Test in ChatGPT playground

## 📝 API Examples

### Creating a Campaign

```bash
curl -X POST http://localhost:3000/functions/create_campaign \
  -H "Content-Type: application/json" \
  -H "X-User-Id: <user-id>" \
  -d '{
    "ad_account_id": "act_123456789",
    "name": "Summer Sale Campaign",
    "objective": "OUTCOME_SALES",
    "status": "PAUSED"
  }'
```

### Creating an Ad Set

```bash
curl -X POST http://localhost:3000/functions/create_adset \
  -H "Content-Type: application/json" \
  -H "X-User-Id: <user-id>" \
  -d '{
    "ad_account_id": "act_123456789",
    "campaign_id": "120123456789",
    "name": "US Audience 18-35",
    "daily_budget": 5000,
    "billing_event": "IMPRESSIONS",
    "optimization_goal": "LINK_CLICKS",
    "targeting": {
      "geo_locations": {
        "countries": ["US"]
      },
      "age_min": 18,
      "age_max": 35
    },
    "status": "PAUSED"
  }'
```

## 🛡️ Security Best Practices

1. **Never commit `.env` to version control**
2. **Rotate encryption keys periodically**
3. **Use HTTPS in production**
4. **Implement proper logging and monitoring**
5. **Regularly update dependencies**
6. **Audit Facebook App permissions**
7. **Implement request signing for production**
8. **Set up proper CORS policies**

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support & Contributing

For issues, feature requests, or contributions:
1. Check existing issues
2. Create detailed bug reports
3. Submit pull requests with tests

## 🔗 Related Resources

- [Facebook Business SDK](https://github.com/facebook/facebook-nodejs-business-sdk)
- [OpenAI Platform Docs](https://platform.openai.com/docs)
- [Express.js Documentation](https://expressjs.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

**Built with ❤️ for seamless Facebook Ads management via ChatGPT**

