# DevAlert - Email Monitoring System Setup Guide

## What This Does
Monitors CEO's Gmail for error emails from Supabase, Whalesync, Airtable, Claap and sends instant Slack alerts to your tech team.

## Features
- ✅ Runs every 10 minutes automatically (Vercel cron)
- ✅ No AI = Super lightweight (stays within free tier)
- ✅ Simple keyword matching for errors
- ✅ Formatted Slack notifications
- ✅ Urgency classification (Critical, Error, Warning, Info)

---

## Setup Instructions

### 1. Set Up Google Cloud Project (for Gmail API)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Enable **Gmail API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"

4. Create OAuth 2.0 Credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Application type: "Web application"
   - Authorized redirect URIs: `http://localhost:3000/oauth/callback`
   - Save the Client ID and Client Secret

5. Get Refresh Token:
   - Use this tool to generate: https://developers.google.com/oauthplayground/
   - Or run the included script: `node scripts/get-refresh-token.js`
   - Authorize with CEO's Gmail account
   - Copy the refresh token

### 2. Set Up Slack Webhook

1. Go to your Slack workspace
2. Visit: https://api.slack.com/messaging/webhooks
3. Click "Create New App" > "From scratch"
4. Name it "DevAlert" and select your workspace
5. Go to "Incoming Webhooks" and activate it
6. Click "Add New Webhook to Workspace"
7. Select the channel (e.g., #tech-alerts)
8. Copy the webhook URL

### 3. Deploy to Vercel

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```

2. Login to Vercel:
   ```bash
   vercel login
   ```

3. Set up environment variables in Vercel:
   ```bash
   vercel env add GMAIL_CLIENT_ID
   vercel env add GMAIL_CLIENT_SECRET
   vercel env add GMAIL_REDIRECT_URI
   vercel env add GMAIL_REFRESH_TOKEN
   vercel env add SLACK_WEBHOOK_URL
   ```
   Paste each value when prompted.

4. Deploy:
   ```bash
   vercel --prod
   ```

5. Verify cron job:
   - Go to your Vercel dashboard
   - Click on your project
   - Go to "Settings" > "Cron Jobs"
   - You should see the job running every 10 minutes

---

## Configuration

### Add More Services to Monitor

Edit `api/check-emails.js` and add to the `SERVICE_EMAILS` array:

```javascript
const SERVICE_EMAILS = [
  { pattern: 'support@whalesync.com', name: 'Whalesync' },
  { pattern: '@supabase', name: 'Supabase' },
  { pattern: 'notifications@airtable.com', name: 'Airtable' },
  { pattern: 'noreply@claap.io', name: 'Claap' },
  { pattern: 'alerts@yourservice.com', name: 'YourService' }, // Add here
];
```

### Add More Error Keywords

Edit the `ERROR_KEYWORDS` array:

```javascript
const ERROR_KEYWORDS = [
  'error', 'failed', 'failure', 'down', 'alert',
  'critical', 'urgent', 'issue', 'problem', 'warning',
  'outage', 'timeout', // Add more keywords
];
```

### Change Cron Schedule

Edit `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/check-emails",
      "schedule": "*/5 * * * *"  // Every 5 minutes instead of 10
    }
  ]
}
```

Cron schedule format: `minute hour day month dayOfWeek`
- `*/5 * * * *` = Every 5 minutes
- `*/10 * * * *` = Every 10 minutes  
- `0 * * * *` = Every hour

---

## Testing

### Test Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` file (copy from `.env.example` and fill in values)

3. Run local test:
   ```bash
   npm run dev
   ```

4. Visit: `http://localhost:3000/api/check-emails`

### Test in Production

After deployment, manually trigger the function:
```bash
curl https://your-project.vercel.app/api/check-emails
```

Or visit the URL in your browser.

---

## How It Works

1. **Vercel Cron** triggers the function every 10 minutes
2. Function connects to Gmail API using OAuth
3. Fetches unread emails from last 15 minutes
4. Checks if sender matches monitored services (Whalesync, Supabase, etc.)
5. Checks if subject/body contains error keywords
6. Classifies urgency based on keywords
7. Sends formatted alert to Slack
8. Returns summary of what was processed

---

## Slack Alert Example

```
🔴 CRITICAL Supabase Alert

From: noreply@supabase.com
Time: Tue, 17 Dec 2024 10:30:00

Subject: Database Connection Failed - Project ID: xyz123

Preview: Your database connection has failed. Please check your 
connection string and try again...
```

---

## Cost

**FREE** if you stay within:
- Vercel Free Tier: 100 cron executions/day (6 per hour = 144/day, so you're over)
- Gmail API: 1 billion requests/day (you'll use ~144/day)
- Slack: Unlimited webhooks

**Note:** Vercel free tier allows 100 cron jobs per day. Running every 10 minutes = 144 jobs/day, which exceeds the limit. Options:
1. Run every 15 minutes instead (96 jobs/day) ✅
2. Upgrade to Vercel Pro ($20/month) for unlimited cron
3. Use a different service like Railway or Render (also free)

**Recommended:** Change to every 15 minutes to stay free.

---

## Troubleshooting

### "Gmail API not enabled"
- Make sure Gmail API is enabled in Google Cloud Console

### "Invalid refresh token"
- Regenerate the refresh token using OAuth Playground
- Make sure the token has `https://www.googleapis.com/auth/gmail.readonly` scope

### "No emails found"
- Check that emails are actually unread in the CEO's inbox
- Verify the sender addresses match what you configured
- Adjust the time window (currently 15 minutes)

### "Slack webhook failed"
- Verify the webhook URL is correct
- Check that the Slack app hasn't been removed from the channel

---

## Security Notes

- ✅ Uses OAuth 2.0 (no password storage)
- ✅ Read-only Gmail access
- ✅ Environment variables stored securely in Vercel
- ✅ No data stored anywhere (direct Gmail → Slack)
- ⚠️ CEO must authorize the app with their Google account

---

## Future Enhancements (Optional)

1. **Dashboard**: Add a simple web UI to see alert history
2. **Mark as Read**: Automatically mark alerted emails as read
3. **Smart Filtering**: Skip duplicate alerts for same issue
4. **Multiple Channels**: Route different services to different Slack channels
5. **Discord Support**: Add Discord webhooks alongside Slack
6. **Email Digest**: Send daily summary of all alerts

---

## Support

If you encounter issues, check:
1. Vercel logs: `vercel logs`
2. Slack channel for test messages
3. Gmail API quotas in Google Cloud Console

For questions, refer to:
- [Gmail API Docs](https://developers.google.com/gmail/api)
- [Vercel Cron Docs](https://vercel.com/docs/cron-jobs)
- [Slack Webhooks Docs](https://api.slack.com/messaging/webhooks)
