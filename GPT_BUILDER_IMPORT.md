# GPT Builder Import Guide

## ✅ Fixed! OpenAPI Schema Now Available

Your OpenAPI schema is now being served at:
- **Public URL**: https://dbebc2215f2f.ngrok-free.app/openapi.yaml
- **Local URL**: http://localhost:3000/openapi.yaml

---

## 🚀 How to Import into GPT Builder

### Method 1: Import from URL (Recommended)

1. **Go to GPT Builder**: https://chat.openai.com/gpts/editor

2. **Click "Configure" tab**

3. **Scroll to "Actions" section**

4. **Click "Create new action"**

5. **Click "Import from URL"**

6. **Enter this URL**:
   ```
   https://dbebc2215f2f.ngrok-free.app/openapi.yaml
   ```

7. **Click "Import"**

8. ✅ **Done!** All your actions should now be imported with the correct server URL

---

### Method 2: Manual Paste (Alternative)

If the URL import doesn't work:

1. **Copy the OpenAPI schema**:
   ```bash
   cat /Users/julesskinner/Documents/Development/adease_chatgpt/openapi.yaml
   ```

2. **In GPT Builder → Actions → Create new action**

3. **Paste the entire YAML content** into the schema editor

4. **Click "Save"**

---

## 🔐 Configure Authentication

After importing the actions:

1. **Scroll to "Authentication" in Actions section**

2. **Select "OAuth"**

3. **Fill in the OAuth settings**:
   - **Client ID**: `1333810607759149`
   - **Client Secret**: `317666886374f823ca111de05a0284ee`
   - **Authorization URL**: `https://www.facebook.com/v22.0/dialog/oauth`
   - **Token URL**: `https://graph.facebook.com/oauth/access_token`
   - **Scope**: `email ads_management ads_read public_profile pages_show_list pages_read_engagement business_management`

4. **Save**

---

## 📝 Add Instructions

In the "Instructions" section of GPT Builder, add:

```
You are AdEase, a Facebook Ads Manager assistant.

Your capabilities:
- Connect users to Facebook accounts
- List their ad accounts and pages
- Create campaigns with various objectives (OUTCOME_TRAFFIC, OUTCOME_AWARENESS, etc.)
- Create ad sets with targeting (location, age, interests)
- Manage campaign status (pause/activate)

Workflow:
1. Check if user is authenticated (use listAdAccounts)
2. If not authenticated or API returns error, guide them to connect Facebook
3. Ask which ad account to use
4. Guide through campaign creation:
   - Campaign name and objective
   - Budget and targeting for ad set
5. Always create with PAUSED status for review
6. Provide campaign IDs after creation

Be conversational, ask clarifying questions, and explain options clearly.
When creating campaigns, always suggest OUTCOME_TRAFFIC for driving website visits,
OUTCOME_AWARENESS for brand awareness, or OUTCOME_LEADS for lead generation.
```

---

## 🧪 Test Your GPT

After setup, test with:

**Test 1:**
```
Show me my Facebook ad accounts
```
Expected: Lists your 4 ad accounts (or prompts for Facebook login)

**Test 2:**
```
Create a campaign called "Test Campaign" for website traffic using the Adease account
```
Expected: Creates campaign, returns campaign ID

**Test 3:**
```
List my campaigns
```
Expected: Shows campaign status (though this endpoint isn't implemented yet)

---

## 📊 Available Actions

After import, you should see these actions:

1. **listAdAccounts** - List user's ad accounts
2. **createCampaign** - Create new campaign
3. **getPages** - Get Facebook pages
4. **updateStatus** - Update campaign/ad set/ad status
5. **createAdSet** - Create ad set (may need parameter adjustment)

---

## ⚠️ Important Notes

**Before Testing:**
1. ✅ Make sure Facebook App redirect URI is updated:
   ```
   https://dbebc2215f2f.ngrok-free.app/auth/facebook/callback
   ```
   
2. ✅ Ensure ngrok is running:
   ```bash
   curl https://dbebc2215f2f.ngrok-free.app/health
   ```

3. ✅ Server must be running:
   ```bash
   # Check logs to confirm it's up
   tail -f logs/app.log
   ```

**When ngrok Restarts:**
- ngrok free URLs change on restart
- Update `openapi.yaml` with new ngrok URL (line 7)
- Restart server to reload
- Re-import in GPT Builder with new URL

---

## 🔍 Troubleshooting

### "Could not find valid URL in servers"
**Fixed!** The OpenAPI file now has proper `servers` section.

### Actions not appearing
- Verify the OpenAPI URL is accessible: `curl https://dbebc2215f2f.ngrok-free.app/openapi.yaml`
- Try manual paste method instead

### OAuth not working
- Check Facebook App redirect URI matches ngrok URL
- Verify Client ID and Secret are correct
- Ensure all required scopes are included

### API calls failing
- Check ngrok is running: `curl https://dbebc2215f2f.ngrok-free.app/health`
- View requests in ngrok dashboard: http://localhost:4040
- Check server logs: `tail -f logs/app.log`

---

## 🎉 Success Indicators

You'll know it's working when:
1. ✅ GPT Builder imports without errors
2. ✅ All 5 actions appear in the actions list
3. ✅ Server URL shows: `https://dbebc2215f2f.ngrok-free.app`
4. ✅ Authentication section shows OAuth configured
5. ✅ Test queries in ChatGPT trigger API calls (check ngrok dashboard)

---

## 📚 Next Steps

Once imported and tested:
1. Save your GPT
2. Test the full campaign creation flow
3. Share with team (if desired)
4. Consider production deployment (Railway, AWS, etc.)

---

**Your OpenAPI schema is ready! Import it now and start creating campaigns from ChatGPT!** 🚀

