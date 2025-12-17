# DevAlert 🚨

**Lightweight Email Monitoring System for SaaS Service Alerts**

Automatically monitors CEO's Gmail for error notifications from services like Supabase, Whalesync, Airtable, and Claap, then sends instant Slack alerts to your tech team.

---

## Why This Exists

**Problem:** CEO's email receives all error notifications from various SaaS tools. Tech team discovers issues late (sometimes the next day) because they have to wait for CEO to forward emails.

**Solution:** DevAlert monitors the CEO's Gmail, detects service errors automatically, and alerts the tech team in real-time via Slack.

---

## Features

- ✅ **Automatic monitoring** - Runs every 10-15 minutes via Vercel cron
- ✅ **No AI needed** - Simple keyword matching keeps it fast and free
- ✅ **Smart detection** - Identifies emails from monitored services
- ✅ **Urgency classification** - Critical, Error, Warning, Info
- ✅ **Instant Slack alerts** - Formatted notifications to tech channel
- ✅ **Zero cost** - Stays within Vercel free tier
- ✅ **Secure** - OAuth 2.0, read-only Gmail access

---

## Quick Start

1. **Clone and install**
   ```bash
   git clone <your-repo>
   cd devalert-email-monitor
   npm install
   ```

2. **Set up credentials**
   - Get Gmail OAuth credentials (see SETUP.md)
   - Get Slack webhook URL
   - Add to `.env` file

3. **Deploy to Vercel**
   ```bash
   vercel --prod
   ```

4. **Done!** Alerts will start flowing to Slack automatically.

📖 **Full setup guide:** See [SETUP.md](SETUP.md)

---

## Monitored Services

Currently configured to monitor:
- **Whalesync** - support@whalesync.com
- **Supabase** - Any @supabase.com email
- **Airtable** - notifications@airtable.com
- **Claap** - noreply@claap.io

Easy to add more in `api/check-emails.js`

---

## Example Slack Alert

```
🔴 CRITICAL Supabase Alert

From: noreply@supabase.com
Time: Tue, 17 Dec 2024 10:30:00

Subject: Database Connection Failed

Preview: Your database connection has failed...
```

---

## License

MIT - Use for your university project or anything else.
