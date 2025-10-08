# Testing Guide - AdEase ChatGPT App

## Testing the Application

### 1. Manual Testing with cURL

#### Test Health Endpoint

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-10-08T...",
  "uptime": 123.45,
  "environment": "development"
}
```

#### Test Authentication Flow

**Step 1: Generate OAuth URL**

```bash
curl http://localhost:3000/auth/facebook?session_id=test-session-123
```

Response:
```json
{
  "success": true,
  "data": {
    "authUrl": "https://www.facebook.com/v20.0/dialog/oauth?...",
    "state": "random-state-string"
  }
}
```

**Step 2: Visit the OAuth URL in browser**

The user will be redirected to Facebook, grant permissions, and be redirected back to:
```
http://localhost:3000/auth/facebook/callback?code=...&state=...
```

**Step 3: Check Auth Status**

```bash
curl "http://localhost:3000/auth/status?user_id=USER_ID_FROM_STEP_2"
```

### 2. Testing Function Endpoints

#### List Ad Accounts

```bash
curl -X POST http://localhost:3000/functions/list_ad_accounts \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{}'
```

#### Create Campaign

```bash
curl -X POST http://localhost:3000/functions/create_campaign \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -H "X-Session-Id: test-session-123" \
  -d '{
    "ad_account_id": "act_123456789",
    "name": "Test Campaign",
    "objective": "OUTCOME_TRAFFIC",
    "status": "PAUSED"
  }'
```

#### Create Ad Set

```bash
curl -X POST http://localhost:3000/functions/create_adset \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_123456789",
    "campaign_id": "120123456789",
    "name": "Test Ad Set",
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
```

#### Get Pages

```bash
curl -X POST http://localhost:3000/functions/get_pages \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID"
```

#### Upload Image

```bash
curl -X POST http://localhost:3000/functions/upload_image \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_123456789",
    "image_url": "https://example.com/image.jpg",
    "file_name": "ad_image.jpg"
  }'
```

#### Create Creative

```bash
curl -X POST http://localhost:3000/functions/create_creative \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_123456789",
    "name": "Test Creative",
    "page_id": "123456789",
    "object_story_spec": {
      "page_id": "123456789",
      "link_data": {
        "message": "Check out our amazing product!",
        "link": "https://example.com",
        "image_hash": "IMAGE_HASH_FROM_UPLOAD",
        "call_to_action": {
          "type": "LEARN_MORE"
        }
      }
    }
  }'
```

#### Create Ad

```bash
curl -X POST http://localhost:3000/functions/create_ad \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "ad_account_id": "act_123456789",
    "name": "Test Ad",
    "adset_id": "120123456789",
    "creative_id": "120123456789",
    "status": "PAUSED"
  }'
```

#### Get Insights

```bash
curl -X POST http://localhost:3000/functions/get_insights \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "object_id": "120123456789",
    "date_preset": "last_7d"
  }'
```

#### Update Status

```bash
curl -X POST http://localhost:3000/functions/update_status \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "object_id": "120123456789",
    "status": "ACTIVE"
  }'
```

### 3. Testing with Postman

Import the following collection:

**Collection: AdEase ChatGPT App**

Variables:
- `base_url`: `http://localhost:3000`
- `user_id`: Your user ID from authentication
- `session_id`: Any unique session identifier

Create requests for each endpoint above.

### 4. Testing with Facebook Graph API Explorer

Visit: https://developers.facebook.com/tools/explorer/

1. Select your Facebook App
2. Generate User Access Token with required permissions
3. Test queries directly:
   - `/me/adaccounts`
   - `/act_<ACCOUNT_ID>/campaigns`
   - `/act_<ACCOUNT_ID>/insights`

### 5. Integration Testing

Create a test script:

```typescript
// test/integration.test.ts
import axios from 'axios';

const BASE_URL = 'http://localhost:3000';
let userId: string;
let sessionId = 'test-session-' + Date.now();

describe('AdEase Integration Tests', () => {
  test('Health check', async () => {
    const response = await axios.get(`${BASE_URL}/health`);
    expect(response.status).toBe(200);
    expect(response.data.status).toBe('ok');
  });

  test('Generate OAuth URL', async () => {
    const response = await axios.get(`${BASE_URL}/auth/facebook`, {
      params: { session_id: sessionId }
    });
    expect(response.data.success).toBe(true);
    expect(response.data.data.authUrl).toContain('facebook.com');
  });

  // Add more tests...
});
```

### 6. Load Testing

Use Apache Bench or k6:

```bash
# Apache Bench
ab -n 1000 -c 10 http://localhost:3000/health

# k6
k6 run load-test.js
```

**load-test.js:**
```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  let res = http.get('http://localhost:3000/health');
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 200ms': (r) => r.timings.duration < 200,
  });
  sleep(1);
}
```

### 7. Database Testing

```bash
# Connect to SQLite database
sqlite3 data/adease.db

# Check tables
.tables

# Query users
SELECT * FROM users;

# Query sessions
SELECT * FROM sessions;

# Check OAuth states
SELECT * FROM oauth_states;
```

### 8. Error Testing

Test error scenarios:

**Invalid User ID:**
```bash
curl -X POST http://localhost:3000/functions/list_ad_accounts \
  -H "Content-Type: application/json" \
  -H "X-User-Id: invalid-user-id"
```

Expected: 401 Unauthorized

**Missing Parameters:**
```bash
curl -X POST http://localhost:3000/functions/create_campaign \
  -H "Content-Type: application/json" \
  -H "X-User-Id: YOUR_USER_ID" \
  -d '{
    "name": "Test Campaign"
  }'
```

Expected: 400 Bad Request

**Rate Limiting:**
```bash
# Send 100+ requests rapidly
for i in {1..150}; do
  curl http://localhost:3000/health &
done
wait
```

Expected: Some requests return 429 Too Many Requests

### 9. Security Testing

**CSRF Protection:**
- Try OAuth callback with invalid state parameter
- Should fail with "Invalid or expired OAuth state"

**Token Encryption:**
- Check database: tokens should be encrypted
- Verify they're decrypted correctly when used

**Input Validation:**
- Send malformed JSON
- Send SQL injection attempts
- Send XSS payloads

### 10. Monitoring Tests

Check logs:

```bash
# View application logs
tail -f logs/app.log

# View error logs
tail -f logs/error.log

# Search for specific events
grep "Created campaign" logs/app.log
grep "ERROR" logs/app.log
```

## Automated Testing

### Unit Tests (Future)

```bash
npm test
```

### Coverage Report

```bash
npm run test:coverage
```

### CI/CD Integration

Add to GitHub Actions:

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test
      - run: npm run lint
```

## Common Test Scenarios

### Complete Campaign Creation Flow

1. Authenticate user
2. List ad accounts
3. Create campaign
4. Get user's pages
5. Create ad set
6. Upload image
7. Create creative
8. Create ad
9. Get insights
10. Update status to ACTIVE

### Error Recovery Flow

1. Create campaign (success)
2. Create ad set with invalid targeting (fail)
3. Retry with correct targeting (success)
4. Verify campaign still exists

### Token Expiry Flow

1. Authenticate user
2. Manually expire token in database
3. Try to list ad accounts
4. Should return token expired error
5. Re-authenticate
6. List ad accounts (success)

## Test Data

### Sample Targeting Object

```json
{
  "geo_locations": {
    "countries": ["US", "CA", "GB"]
  },
  "age_min": 18,
  "age_max": 65,
  "genders": [1, 2],
  "interests": [
    { "id": "6003139266461", "name": "Technology" }
  ]
}
```

### Sample Creative Spec

```json
{
  "page_id": "123456789",
  "link_data": {
    "message": "Discover amazing products at unbeatable prices!",
    "name": "Shop Now",
    "description": "Limited time offer",
    "link": "https://example.com/shop",
    "image_hash": "abc123def456",
    "call_to_action": {
      "type": "SHOP_NOW",
      "value": {
        "link": "https://example.com/shop"
      }
    }
  }
}
```

---

**Happy Testing! 🧪**

