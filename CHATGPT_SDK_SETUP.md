# ChatGPT SDK Connector Setup Guide

## ✅ MCP Server Ready!

Your MCP (Model Context Protocol) server is now running and ready for ChatGPT SDK integration.

---

## 🌐 Your MCP Connector URL

```
https://dbebc2215f2f.ngrok-free.app/mcp
```

**Status**: ✅ Live and responding
**Protocol**: MCP (Model Context Protocol) 2024-11-05
**Tools Available**: 5

---

## 🚀 How to Connect to ChatGPT (5 Minutes)

### Step 1: Enable Developer Mode in ChatGPT

1. Open **ChatGPT** (web or desktop app)
2. Go to **Settings** (bottom left)
3. Navigate to **Connectors** → **Advanced**
4. Toggle **"Developer mode"** to ON
5. You should now see a **"Create"** button under **Settings → Connectors**

---

### Step 2: Create Your Connector

1. In ChatGPT, go to **Settings → Connectors**
2. Click **"Create"** button
3. Fill in the connector details:

   **Connector name:**
   ```
   AdEase Facebook Ads Manager
   ```

   **Description:**
   ```
   Create and manage Facebook advertising campaigns. This connector allows you to list ad accounts, create campaigns with various objectives, create ad sets with targeting and budgets, manage Facebook pages, and update campaign status. Use this when the user wants to run Facebook ads, create marketing campaigns, or manage their ad accounts.
   ```

   **Connector URL:**
   ```
   https://dbebc2215f2f.ngrok-free.app/mcp
   ```

4. Click **"Create"**

5. ✅ **Success!** You should see a list of 5 tools:
   - `list_ad_accounts`
   - `create_campaign`
   - `get_pages`
   - `update_status`
   - `create_adset`

---

### Step 3: Enable Connector in a Conversation

1. Open a **new chat** in ChatGPT
2. Click the **"+"** button near the message composer
3. Choose **"Developer mode"**
4. Toggle **ON** your "AdEase Facebook Ads Manager" connector
5. The tools are now available! 🎉

---

## 🧪 Test Your Integration

### Test 1: List Ad Accounts

In your ChatGPT conversation, say:
```
Use the AdEase connector to show me my Facebook ad accounts
```

**Expected behavior:**
- ChatGPT calls `list_ad_accounts` tool
- Returns your 4 ad accounts (or prompts for authentication if needed)
- Displays: Aurora Lauriola, Jules Skinner, Adease, VYBE

### Test 2: Create Campaign

```
Use AdEase to create a campaign called "Holiday Sale 2025" for driving traffic using the Adease account
```

**Expected behavior:**
- ChatGPT calls `create_campaign` tool with parameters
- Returns campaign ID
- Confirms creation

### Test 3: Full Workflow

```
I want to create a complete Facebook ad campaign from scratch
```

**Expected conversation:**
- ChatGPT lists your ad accounts
- Asks which account to use
- Asks for campaign name and objective
- Creates campaign
- Provides campaign ID and status

---

## 🔍 Monitoring Your MCP Server

### Watch Requests in Real-Time

**Option 1: ngrok Dashboard**
```
http://localhost:4040
```
Shows all incoming requests from ChatGPT

**Option 2: Application Logs**
```bash
tail -f logs/app.log
```
Shows detailed MCP requests and responses

**Option 3: Server Console**
Watch the terminal where `npm run dev` is running

---

## 📊 Available Tools

Your MCP server exposes these tools to ChatGPT:

| Tool | Description | Status |
|------|-------------|--------|
| `list_ad_accounts` | List user's ad accounts | ✅ Tested |
| `create_campaign` | Create new campaign | ✅ Tested |
| `get_pages` | Get Facebook pages | ✅ Ready |
| `update_status` | Update campaign/ad/adset status | ✅ Tested |
| `create_adset` | Create ad set with targeting | ✅ Ready |

---

## 🔐 Authentication Flow

### How It Works

1. **ChatGPT calls tool** (e.g., `list_ad_accounts`)
2. **Your server checks** if user is authenticated
3. **If not authenticated**:
   - Server returns `authRequired: true` with `authUrl`
   - ChatGPT shows the auth link to user
   - User clicks, authenticates with Facebook
   - User gets a userId
4. **On subsequent calls**:
   - ChatGPT includes `X-User-Id` header
   - Server uses stored encrypted token
   - Calls Facebook API successfully

### Current Test User

You already have a test user authenticated:
- **User ID**: `test-user-1759901525527`
- **Facebook ID**: `311468628004934`
- **Name**: Jules Skinner
- **Access Token**: Encrypted in database
- **Expiry**: 60 days from now

When testing in ChatGPT, you'll need to provide this user ID somehow, or complete a fresh OAuth flow.

---

## ⚙️ Configuration Details

### ngrok URL
```
https://dbebc2215f2f.ngrok-free.app
```

### MCP Endpoint
```
https://dbebc2215f2f.ngrok-free.app/mcp
```

### Facebook App (Development)
- **App ID**: `1333810607759149`
- **App Secret**: `317666886374f823ca111de05a0284ee`
- **OAuth Redirect**: `https://dbebc2215f2f.ngrok-free.app/auth/facebook/callback`

### Ad Account (For Testing)
- **ID**: `act_164813806395062`
- **Name**: Adease
- **Currency**: GBP

---

## 🔄 Refreshing Metadata

When you add new tools or change descriptions:

1. **Update** `src/routes/mcp.ts` (add new tools to the `tools` array)
2. **Restart** your server (tsx will auto-reload)
3. **In ChatGPT** → Settings → Connectors → Your connector → **"Refresh"**
4. **Verify** the new tools appear

---

## 🚨 Important: Facebook App OAuth Redirect

Before testing authentication in ChatGPT, update your Facebook App:

1. Go to: https://developers.facebook.com/apps/1333810607759149/fb-login/settings/
2. Add to **Valid OAuth Redirect URIs**:
   ```
   https://dbebc2215f2f.ngrok-free.app/auth/facebook/callback
   ```
3. **Save Changes**

---

## 📱 Testing on Mobile

Once the connector is linked on web:
- It automatically works on ChatGPT mobile apps
- Test the same prompts on iOS/Android

---

## 🎯 Example Conversation in ChatGPT

**You:** "I want to create a Facebook ad campaign"

**ChatGPT:** "I'll help you create a Facebook ad campaign using the AdEase connector. Let me first check your ad accounts. [calls list_ad_accounts tool]"

**ChatGPT:** "You have 4 ad accounts:
1. Aurora Lauriola (act_1092489607765453)
2. Jules Skinner (act_464158668348994)
3. Adease (act_164813806395062)
4. VYBE (act_654034807422565)

Which account would you like to use?"

**You:** "Use the Adease account"

**ChatGPT:** "Great! What would you like to name your campaign?"

**You:** "Summer Product Launch 2025"

**ChatGPT:** "What's your campaign objective? Here are the options:
- Drive traffic to website (OUTCOME_TRAFFIC)
- Increase brand awareness (OUTCOME_AWARENESS)
- Generate leads (OUTCOME_LEADS)
- Drive sales (OUTCOME_SALES)"

**You:** "Drive traffic"

**ChatGPT:** "[calls create_campaign tool] Perfect! Your campaign 'Summer Product Launch 2025' has been created successfully! Campaign ID: 120238251135750012. The campaign is currently PAUSED so you can review it before launching."

---

## 🔍 Debugging

### View MCP Requests

Check your logs:
```bash
tail -f logs/app.log | grep MCP
```

### Test MCP Directly

```bash
# Initialize
curl -X POST https://dbebc2215f2f.ngrok-free.app/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "method": "initialize",
    "params": {}
  }'

# List tools
curl -X POST https://dbebc2215f2f.ngrok-free.app/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "method": "tools/list",
    "params": {}
  }'
```

### Common Issues

**"Connector not working"**
- Verify ngrok is running: `curl https://dbebc2215f2f.ngrok-free.app/health`
- Check logs for errors: `tail -f logs/app.log`
- Refresh metadata in ChatGPT

**"Authentication required"**
- User needs to complete OAuth flow
- Update Facebook App redirect URI with ngrok URL

**"Tool calls failing"**
- Check X-User-Id header is being sent
- Verify user token isn't expired
- Review logs for specific errors

---

## 🎊 You're Ready!

**Your MCP Connector URL:**
```
https://dbebc2215f2f.ngrok-free.app/mcp
```

**Next Steps:**
1. ✅ Enable Developer Mode in ChatGPT (done)
2. ✅ Create connector with the URL above
3. ✅ Enable in a new chat
4. ✅ Start creating Facebook campaigns!

**Test immediately with:**
```
Use the AdEase connector to show my Facebook ad accounts
```

---

## 📊 What's Working

- ✅ MCP protocol implementation
- ✅ 5 tools advertised
- ✅ Tool calls working
- ✅ Campaign creation tested (2 campaigns created!)
- ✅ Ad accounts listing
- ✅ Status management
- ✅ Public endpoint via ngrok

**Status: READY FOR CHATGPT INTEGRATION! 🚀**

---

## 🔗 Quick Links

- **MCP Endpoint**: https://dbebc2215f2f.ngrok-free.app/mcp
- **Health Check**: https://dbebc2215f2f.ngrok-free.app/health
- **ngrok Dashboard**: http://localhost:4040
- **Facebook App**: https://developers.facebook.com/apps/1333810607759149

---

**Happy creating! Your ChatGPT App is live! 🎉**

