/**
 * User onboarding routes - Simplified authentication portal
 */
import express, { Request, Response } from 'express';
import { getFacebookAuthService } from '../services/facebookAuth';
import { getDatabase } from '../models/database';
import logger from '../utils/logger';

const router = express.Router();

/**
 * GET /onboarding
 * Landing page for users coming from ChatGPT
 */
router.get('/', (req: Request, res: Response) => {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AdEase - Connect Facebook Account</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 20px;
            padding: 40px;
            max-width: 500px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 28px;
        }
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            font-size: 14px;
        }
        .step {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 12px;
            margin-bottom: 20px;
            border-left: 4px solid #667eea;
        }
        .step-number {
            background: #667eea;
            color: white;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            margin-right: 10px;
        }
        .step-title {
            font-weight: 600;
            margin-bottom: 10px;
            color: #333;
        }
        .step-content {
            color: #666;
            font-size: 14px;
            line-height: 1.6;
        }
        .btn {
            background: #1877f2;
            color: white;
            border: none;
            padding: 16px 32px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            width: 100%;
            margin-top: 20px;
            transition: background 0.3s;
        }
        .btn:hover {
            background: #166fe5;
        }
        .feature {
            display: flex;
            align-items: center;
            margin: 10px 0;
            color: #666;
            font-size: 14px;
        }
        .feature::before {
            content: "✓";
            color: #667eea;
            font-weight: bold;
            margin-right: 10px;
            font-size: 18px;
        }
        .logo {
            text-align: center;
            margin-bottom: 30px;
            font-size: 48px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">📊</div>
        <h1>Connect Your Facebook Account</h1>
        <p class="subtitle">AdEase Facebook Ads Manager for ChatGPT</p>

        <div class="step">
            <div class="step-title">
                <span class="step-number">1</span>
                Connect Facebook
            </div>
            <div class="step-content">
                Click the button below to securely connect your Facebook account and grant access to your ad accounts.
            </div>
        </div>

        <div class="step">
            <div class="step-number">2</span>
                Get Your User ID
            </div>
            <div class="step-content">
                After authenticating, you'll receive your unique User ID. Save this - you'll need it in ChatGPT!
            </div>
        </div>

        <div class="step">
            <div class="step-number">3</span>
                Use in ChatGPT
            </div>
            <div class="step-content">
                Return to ChatGPT and provide your User ID. Then you can create and manage Facebook ad campaigns through conversation!
            </div>
        </div>

        <div style="margin-top: 30px;">
            <div class="feature">Create campaigns with any objective</div>
            <div class="feature">Manage ad sets and targeting</div>
            <div class="feature">View performance insights</div>
            <div class="feature">Control campaign status</div>
        </div>

        <a href="/auth/facebook">
            <button class="btn">
                🔐 Connect Facebook Account
            </button>
        </a>

        <p style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
            Your access tokens are encrypted and stored securely. We never see your Facebook password.
        </p>
    </div>
</body>
</html>
  `;

  res.send(html);
});

/**
 * GET /onboarding/success
 * Success page after Facebook authentication
 */
router.get('/success', (req: Request, res: Response) => {
  const userId = req.query.userId as string;
  const userName = req.query.userName as string;

  if (!userId) {
    return res.redirect('/onboarding');
  }

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AdEase - Successfully Connected!</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: white;
            border-radius: 20px;
            padding: 40px;
            max-width: 600px;
            width: 100%;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        .success-icon {
            text-align: center;
            font-size: 64px;
            margin-bottom: 20px;
        }
        h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 28px;
            text-align: center;
        }
        .subtitle {
            color: #666;
            margin-bottom: 30px;
            text-align: center;
        }
        .user-id-box {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 12px;
            margin: 20px 0;
            border: 2px dashed #667eea;
        }
        .label {
            font-weight: 600;
            color: #667eea;
            margin-bottom: 10px;
            font-size: 14px;
            text-transform: uppercase;
        }
        .user-id {
            font-family: 'Courier New', monospace;
            font-size: 18px;
            color: #333;
            background: white;
            padding: 15px;
            border-radius: 8px;
            word-break: break-all;
            margin-bottom: 10px;
        }
        .btn {
            background: #667eea;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            width: 100%;
        }
        .btn:hover {
            background: #5568d3;
        }
        .instructions {
            background: #e8f5e9;
            padding: 20px;
            border-radius: 12px;
            margin-top: 20px;
        }
        .instructions h3 {
            color: #2e7d32;
            margin-bottom: 15px;
            font-size: 16px;
        }
        .instructions ol {
            margin-left: 20px;
            color: #555;
        }
        .instructions li {
            margin: 8px 0;
            line-height: 1.6;
        }
        code {
            background: white;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
            color: #d63384;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="success-icon">✅</div>
        <h1>Successfully Connected!</h1>
        <p class="subtitle">Welcome, ${userName || 'User'}!</p>

        <div class="user-id-box">
            <div class="label">Your User ID</div>
            <div class="user-id" id="userId">${userId}</div>
            <button class="btn" onclick="copyUserId()">📋 Copy User ID</button>
        </div>

        <div class="instructions">
            <h3>🚀 Next Steps: Use in ChatGPT</h3>
            <ol>
                <li>Return to your ChatGPT conversation</li>
                <li>Say: <code>My user ID is ${userId}</code></li>
                <li>ChatGPT will remember it for this conversation</li>
                <li>Start creating campaigns!</li>
            </ol>
        </div>

        <div style="margin-top: 30px; padding: 20px; background: #fff3cd; border-radius: 12px;">
            <strong style="color: #856404;">💡 Important:</strong>
            <p style="color: #856404; margin-top: 8px; font-size: 14px;">
                Save your User ID somewhere safe! You'll need it each time you start a new ChatGPT conversation with the AdEase connector.
            </p>
        </div>
    </div>

    <script>
        function copyUserId() {
            const userIdText = document.getElementById('userId').textContent;
            navigator.clipboard.writeText(userIdText).then(() => {
                const btn = event.target;
                const originalText = btn.textContent;
                btn.textContent = '✅ Copied!';
                setTimeout(() => {
                    btn.textContent = originalText;
                }, 2000);
            });
        }
    </script>
</body>
</html>
  `;

  res.send(html);
});

export default router;

