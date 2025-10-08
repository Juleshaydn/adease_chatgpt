# ChatGPT Integration Guide

## 🎉 Status: READY FOR CHATGPT INTEGRATION!

**ngrok URL**: `https://dbebc2215f2f.ngrok-free.app`
**Status**: ✅ Live and responding
**Facebook App**: 1333810607759149 (Development)
**API Version**: v22.0

---

## Step 1: Update Facebook App OAuth Redirect (2 minutes)

Your Facebook App needs to accept redirects from the ngrok URL.

### Actions Required:

1. Go to [Facebook App Settings](https://developers.facebook.com/apps/1333810607759149/fb-login/settings/)

2. Under **"Valid OAuth Redirect URIs"**, add:
   ```
   https://dbebc2215f2f.ngrok-free.app/auth/facebook/callback
   ```

3. Click **"Save Changes"**

4. **Verify** the redirect is saved

---

## Step 2: Test OAuth Flow with ngrok (1 minute)

Let's verify the OAuth flow works with the public URL:

```bash
# Get OAuth URL
curl https://dbebc2215f2f.ngrok-free.app/auth/facebook

# Visit the returned authUrl in your browser
# After authentication, you should be redirected back successfully
```

---

## Step 3: Register on OpenAI Platform (5 minutes)

### 3.1 Navigate to OpenAI Platform

1. Go to [OpenAI Platform](https://platform.openai.com)
2. Sign in with your OpenAI account
3. Navigate to **"Apps"** or **"Custom GPTs"** section

### 3.2 Create New ChatGPT App

1. Click **"Create New App"** or **"Create GPT"**
2. Choose **"Actions"** or **"App"** mode

### 3.3 Upload Configuration

Upload the `chatgpt-app.json` file located at:
```
/Users/julesskinner/Documents/Development/adease_chatgpt/chatgpt-app.json
```

**Or manually configure:**

**API Base URL**:
```
https://dbebc2215f2f.ngrok-free.app
```

**OAuth Configuration**:
- **Type**: OAuth 2.0
- **Authorization URL**: `https://www.facebook.com/v22.0/dialog/oauth`
- **Token URL**: `https://graph.facebook.com/oauth/access_token`
- **Client ID**: `1333810607759149`
- **Client Secret**: `317666886374f823ca111de05a0284ee`
- **Scopes**: `email,ads_management,ads_read,public_profile,pages_show_list,pages_read_engagement,business_management`

### 3.4 Add Functions

Add these functions (should be auto-imported from chatgpt-app.json):

1. **connect_facebook** - Initiate Facebook connection
2. **list_ad_accounts** - List user's ad accounts
3. **create_campaign** - Create campaign
4. **create_adset** - Create ad set
5. **upload_image** - Upload image
6. **create_creative** - Create creative
7. **create_ad** - Create ad
8. **get_insights** - Get insights
9. **update_status** - Update status
10. **get_pages** - Get Facebook pages

### 3.5 Configure App Name & Instructions

**App Name**: `AdEase - Facebook Ads Manager`

**Instructions/System Prompt**:
```
You are AdEase, a helpful assistant for creating and managing Facebook advertising campaigns.

Your capabilities:
1. Help users connect their Facebook account (if not already connected)
2. List their Facebook ad accounts
3. Create campaigns with various objectives
4. Create ad sets with targeting and budgets
5. Upload images and create ad creatives
6. Create and manage ads
7. View campaign performance insights
8. Update campaign/ad set/ad status (pause, activate)

Conversational Flow:
1. First check if user is authenticated, if not, provide Facebook connection link
2. Ask which ad account they want to use
3. Guide them through campaign creation:
   - Campaign name and objective
   - Ad set name, budget, and targeting (countries, age, interests)
   - Creative elements (images, text, call-to-action)
4. Confirm details before creating
5. Provide campaign/ad IDs and status after creation

Be helpful, ask clarifying questions, and provide recommendations based on best practices.

Always create campaigns with PAUSED status initially so users can review before launching.

If errors occur, explain them in simple terms and suggest solutions.
```

---

## Step 4: Test in ChatGPT (10 minutes)

### 4.1 Basic Test

Once your app is published/enabled, open a new ChatGPT conversation:

**Test 1: Authentication**
```
User: "Help me create a Facebook ad campaign"

Expected: ChatGPT checks auth status, provides connection link if needed
```

**Test 2: List Ad Accounts**
```
User: "Show me my Facebook ad accounts"

Expected: Lists your 4 ad accounts including Adease (164813806395062)
```

**Test 3: Create Campaign**
```
User: "Create a campaign called 'Spring Sale 2025' for traffic to my website using the Adease account"

Expected:
- Confirms ad account
- Asks for additional details (budget, targeting)
- Creates campaign
- Returns campaign ID
```

### 4.2 Full Flow Test

Try this complete workflow:

```
User: "I want to create a Facebook ad campaign"

ChatGPT: "Let me help you create a Facebook ad campaign. First, I'll need to connect your Facebook account..."

User: [Clicks connection link, authenticates]

ChatGPT: "Great! I can see you have 4 ad accounts. Which one would you like to use?"

User: "Use the Adease account"

ChatGPT: "Perfect! Let's create your campaign. What would you like to name it?"

User: "Summer Product Launch"

ChatGPT: "What's your campaign objective?" [Offers options]

User: "Drive traffic to my website"

ChatGPT: "Great! Now let's set up your ad set. What's your daily budget?"

User: "£50 per day"

ChatGPT: "Who would you like to target?" [Asks about location, age, interests]

User: "People in the UK aged 25-45 interested in technology"

ChatGPT: [Creates campaign and ad set, returns IDs]
"Your campaign 'Summer Product Launch' has been created! Campaign ID: 120238..."
```

---

## Step 5: Monitor & Debug (Ongoing)

### View Logs

```bash
# Terminal 1: Watch application logs
tail -f logs/app.log | jq .

# Terminal 2: Watch ngrok requests
curl http://localhost:4040/api/requests | jq .
```

### ngrok Web Interface

Open in browser: http://localhost:4040

This shows:
- All incoming requests
- Request/response details
- Timing information
- Errors

### Common Issues & Solutions

**Issue 1: "URL blocked" during OAuth**
- **Solution**: Ensure ngrok URL is added to Facebook App OAuth redirects

**Issue 2: Functions not working in ChatGPT**
- **Solution**: Verify `chatgpt-app.json` uploaded correctly with ngrok base URL

**Issue 3: "Invalid token" errors**
- **Solution**: Re-authenticate user, token may have expired

**Issue 4: ChatGPT can't reach server**
- **Solution**: Verify ngrok is running: `curl https://dbebc2215f2f.ngrok-free.app/health`

---

## Step 6: Production Deployment (Later)

When ready to move from ngrok to production:

### Option A: Railway (Easiest)

1. Create Railway account
2. Connect GitHub repo
3. Deploy
4. Get production URL (e.g., `https://adease-xxx.railway.app`)
5. Update Facebook App redirect URIs
6. Update ChatGPT App config with production URL

### Option B: AWS/DigitalOcean

See `DEPLOYMENT.md` for comprehensive production deployment guide.

---

## Quick Reference

### ngrok Commands

```bash
# Start ngrok
ngrok http 3000

# Start with custom subdomain (paid plan)
ngrok http 3000 --subdomain=adease

# View status
curl http://localhost:4040/api/tunnels

# Stop ngrok
pkill ngrok
```

### Server Commands

```bash
# Start server
npm run dev

# Check health
curl https://dbebc2215f2f.ngrok-free.app/health

# Test OAuth
curl https://dbebc2215f2f.ngrok-free.app/auth/facebook

# View logs
tail -f logs/app.log
```

### Test User Credentials

**User ID**: `test-user-1759901525527`
**Facebook ID**: `311468628004934`
**Name**: Jules Skinner

### Test Ad Account

**Account ID**: `act_164813806395062`
**Name**: Adease
**Currency**: GBP

### Test Campaign

**Campaign ID**: `120238250451170012`
**Name**: AdEase Test Campaign - 20251008-133314
**Status**: PAUSED

---

## URLs & Resources

**Your Application**:
- Local: http://localhost:3000
- Public (ngrok): https://dbebc2215f2f.ngrok-free.app
- ngrok Dashboard: http://localhost:4040

**Facebook Resources**:
- Developer App: https://developers.facebook.com/apps/1333810607759149
- Graph API Explorer: https://developers.facebook.com/tools/explorer/
- Marketing API Docs: https://developers.facebook.com/docs/marketing-api

**OpenAI Resources**:
- Platform: https://platform.openai.com
- Apps Docs: https://platform.openai.com/docs/apps
- GPTs: https://chat.openai.com/gpts/mine

**Project Files**:
- Configuration: `/Users/julesskinner/Documents/Development/adease_chatgpt/chatgpt-app.json`
- Test Results: `/Users/julesskinner/Documents/Development/adease_chatgpt/FINAL_TEST_RESULTS.md`
- Deployment Guide: `/Users/julesskinner/Documents/Development/adease_chatgpt/DEPLOYMENT.md`

---

## 🎉 You're Ready!

**Status Checklist**:
- ✅ Server running on localhost:3000
- ✅ ngrok exposing server publicly
- ✅ Facebook App configured (dev app)
- ✅ API version updated to v22.0
- ✅ Test user authenticated
- ✅ Campaign creation working
- ✅ chatgpt-app.json updated with ngrok URL

**Next Action**: 
1. Add ngrok redirect URI to Facebook App
2. Register on OpenAI Platform
3. Test in ChatGPT!

**Need Help?** Check the logs or reach out with specific error messages.

---

**🚀 Happy deploying! Your ChatGPT app is live and ready to create Facebook ad campaigns!**

