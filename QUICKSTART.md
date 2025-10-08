# Quick Start Guide

Get up and running with AdEase ChatGPT App in 5 minutes!

## ⚡ Installation

```bash
# Navigate to project directory
cd /Users/julesskinner/Documents/Development/adease_chatgpt

# Install dependencies
npm install

# Start development server
npm run dev
```

The server will start on `http://localhost:3000`

## 🔑 First-Time Setup

Your Facebook App is already configured in `.env`:
- **App ID**: 812235710403655
- **App Secret**: f608bb9c79a114c6167e3d11fa10b743

### Facebook App Configuration Required

Before using the app, ensure your Facebook App has:

1. **OAuth Redirect URI** set in Facebook Developer Console:
   ```
   http://localhost:3000/auth/facebook/callback
   ```

2. **Required Permissions**:
   - ads_management
   - ads_read
   - business_management
   - pages_show_list
   - pages_read_engagement

3. **App is in Development Mode** (for testing)

### How to Configure Facebook App

1. Go to [Facebook Developers](https://developers.facebook.com/apps/)
2. Select your app (ID: 812235710403655)
3. Navigate to **Settings** → **Basic**
4. Add **App Domains**: `localhost`
5. Navigate to **Products** → **Facebook Login** → **Settings**
6. Add OAuth Redirect URI: `http://localhost:3000/auth/facebook/callback`
7. Save changes

## 🧪 Testing the Setup

### 1. Health Check

```bash
curl http://localhost:3000/health
```

Expected output:
```json
{
  "status": "ok",
  "timestamp": "2025-10-08T...",
  "uptime": 123.45,
  "environment": "development"
}
```

### 2. Test Authentication Flow

Open in browser:
```
http://localhost:3000/auth/facebook
```

You'll receive a JSON response with an `authUrl`. Visit that URL in your browser to authenticate.

After authentication, you'll be redirected back with your user ID.

### 3. Test a Function Call

Replace `YOUR_USER_ID` with the user ID from step 2:

```bash
curl -X POST http://localhost:3000/functions/list_ad_accounts \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID"
```

You should see a list of your Facebook ad accounts!

## 📱 Example: Creating Your First Campaign

Here's a complete workflow:

### Step 1: Authenticate

```bash
# Get OAuth URL
curl http://localhost:3000/auth/facebook?session_id=my-session-123

# Visit the authUrl in your browser and complete login
# Save your USER_ID from the callback response
```

### Step 2: List Ad Accounts

```bash
curl -X POST http://localhost:3000/functions/list_ad_accounts \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID"

# Save one of the ad account IDs from the response
```

### Step 3: Create Campaign

```bash
curl -X POST http://localhost:3000/functions/create_campaign \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -H "X-Session-Id: my-session-123" \
  -d '{
    "ad_account_id": "act_YOUR_AD_ACCOUNT_ID",
    "name": "My First Campaign",
    "objective": "OUTCOME_TRAFFIC",
    "status": "PAUSED"
  }'

# Save the campaignId from the response
```

### Step 4: Create Ad Set

```bash
curl -X POST http://localhost:3000/functions/create_adset \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_YOUR_AD_ACCOUNT_ID",
    "campaign_id": "YOUR_CAMPAIGN_ID",
    "name": "US Audience",
    "daily_budget": 5000,
    "billing_event": "IMPRESSIONS",
    "optimization_goal": "LINK_CLICKS",
    "targeting": {
      "geo_locations": {
        "countries": ["US"]
      },
      "age_min": 18,
      "age_max": 65
    },
    "status": "PAUSED"
  }'

# Save the adSetId from the response
```

### Step 5: Get Your Facebook Pages

```bash
curl -X POST http://localhost:3000/functions/get_pages \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID"

# Save one of the page IDs
```

### Step 6: Create Creative

```bash
curl -X POST http://localhost:3000/functions/create_creative \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_YOUR_AD_ACCOUNT_ID",
    "name": "My First Creative",
    "page_id": "YOUR_PAGE_ID",
    "object_story_spec": {
      "page_id": "YOUR_PAGE_ID",
      "link_data": {
        "message": "Check out our amazing product!",
        "link": "https://example.com",
        "call_to_action": {
          "type": "LEARN_MORE"
        }
      }
    }
  }'

# Save the creativeId
```

### Step 7: Create Ad

```bash
curl -X POST http://localhost:3000/functions/create_ad \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_YOUR_AD_ACCOUNT_ID",
    "name": "My First Ad",
    "adset_id": "YOUR_ADSET_ID",
    "creative_id": "YOUR_CREATIVE_ID",
    "status": "PAUSED"
  }'
```

🎉 **Success!** You've created your first complete ad campaign!

### Step 8: Activate Campaign (Optional)

```bash
curl -X POST http://localhost:3000/functions/update_status \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "object_id": "YOUR_CAMPAIGN_ID",
    "status": "ACTIVE"
  }'
```

## 💬 Using with ChatGPT

Once integrated with ChatGPT, users can simply say:

> "Create a Facebook ad campaign for my summer sale targeting US users aged 25-45 with a daily budget of $50"

ChatGPT will:
1. Check if user is authenticated (if not, provide OAuth link)
2. List their ad accounts and ask which to use
3. Create the campaign with the specified objective
4. Create an ad set with the targeting and budget
5. Ask for creative details (images, copy, link)
6. Upload images and create creative
7. Create and attach ads
8. Confirm completion and provide campaign ID

## 📊 Viewing Results

### Get Campaign Insights

```bash
curl -X POST http://localhost:3000/functions/get_insights \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "object_id": "YOUR_CAMPAIGN_ID",
    "date_preset": "last_7d"
  }'
```

You'll see metrics like:
- Impressions
- Clicks
- Spend
- CTR (Click-through rate)
- CPC (Cost per click)
- Reach

## 🐛 Troubleshooting

### "Invalid or expired access token"

Your Facebook token has expired. Re-authenticate:
```bash
curl http://localhost:3000/auth/facebook
# Visit the URL in your browser
```

### "User not found"

Make sure you're using the correct `X-User-Id` header from your authentication response.

### "Missing required parameter"

Check that you're sending all required fields. See [TESTING.md](TESTING.md) for complete parameter lists.

### Server won't start

```bash
# Check if port 3000 is already in use
lsof -i :3000

# Kill the process if needed
kill -9 <PID>

# Check logs
tail -f logs/app.log
```

### Database errors

```bash
# Reset database
rm data/adease.db
npm run dev  # Will recreate the database
```

## 📚 Next Steps

- Read [README.md](README.md) for comprehensive documentation
- See [TESTING.md](TESTING.md) for detailed testing examples
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment
- Review [CHANGELOG.md](CHANGELOG.md) for version history

## 🆘 Getting Help

1. Check the logs: `tail -f logs/app.log`
2. Review Facebook API docs: https://developers.facebook.com/docs/marketing-api
3. Check your Facebook App settings
4. Verify your permissions and access tokens

## 🎓 Learning Resources

- [Facebook Marketing API Overview](https://developers.facebook.com/docs/marketing-api)
- [Campaign Structure Guide](https://www.facebook.com/business/help/1679164588982352)
- [Ad Targeting Options](https://www.facebook.com/business/help/182371508761821)
- [Creative Specifications](https://www.facebook.com/business/help/103816146375741)

---

**Ready to create amazing ad campaigns! 🚀**

