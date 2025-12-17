// DevAlert - Lightweight Email Monitor for Vercel
// Checks Gmail for service errors and sends Slack alerts

const { google } = require('googleapis');

// Configuration
const SERVICE_EMAILS = [
  { pattern: 'support@whalesync.com', name: 'Whalesync' },
  { pattern: '@supabase', name: 'Supabase' }, // Matches any @supabase.com email
  { pattern: 'notifications@airtable.com', name: 'Airtable' },
  { pattern: 'noreply@claap.io', name: 'Claap' },
];

const ERROR_KEYWORDS = [
  'error', 'failed', 'failure', 'down', 'alert', 
  'critical', 'urgent', 'issue', 'problem', 'warning'
];

// Main handler function
export default async function handler(req, res) {
  try {
    // Only allow GET or POST
    if (req.method !== 'GET' && req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    // Initialize Gmail API
    const auth = await getGmailAuth();
    const gmail = google.gmail({ version: 'v1', auth });

    // Get unread emails from the last 15 minutes
    const emails = await fetchRecentEmails(gmail);
    
    if (emails.length === 0) {
      return res.status(200).json({ 
        message: 'No new emails to process',
        checked: new Date().toISOString()
      });
    }

    // Process emails and send alerts
    const alerts = [];
    for (const email of emails) {
      const alert = await processEmail(gmail, email);
      if (alert) {
        await sendSlackAlert(alert);
        alerts.push(alert);
        
        // Mark email as read (optional)
        // await markAsRead(gmail, email.id);
      }
    }

    return res.status(200).json({
      message: `Processed ${emails.length} emails, sent ${alerts.length} alerts`,
      alerts: alerts.map(a => ({ service: a.service, subject: a.subject })),
      checked: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ 
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
}

// Authenticate with Gmail using OAuth2
async function getGmailAuth() {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET,
    process.env.GMAIL_REDIRECT_URI
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GMAIL_REFRESH_TOKEN
  });

  return oauth2Client;
}

// Fetch recent unread emails
async function fetchRecentEmails(gmail) {
  // Search for unread emails from the last 15 minutes
  const fifteenMinsAgo = Math.floor(Date.now() / 1000) - (15 * 60);
  
  const response = await gmail.users.messages.list({
    userId: 'me',
    q: `is:unread after:${fifteenMinsAgo}`,
    maxResults: 20
  });

  return response.data.messages || [];
}

// Process individual email
async function processEmail(gmail, message) {
  // Get full email details
  const email = await gmail.users.messages.get({
    userId: 'me',
    id: message.id,
    format: 'full'
  });

  const headers = email.data.payload.headers;
  const from = headers.find(h => h.name === 'From')?.value || '';
  const subject = headers.find(h => h.name === 'Subject')?.value || '';
  const date = headers.find(h => h.name === 'Date')?.value || '';
  
  // Get email body
  const body = extractBody(email.data.payload);

  // Check if email is from a monitored service
  const service = identifyService(from);
  if (!service) {
    return null; // Not a service we monitor
  }

  // Check if it's an error/alert
  const isError = containsErrorKeywords(subject, body);
  const urgency = determineUrgency(subject, body);

  return {
    id: message.id,
    service: service,
    from: from,
    subject: subject,
    date: date,
    isError: isError,
    urgency: urgency,
    snippet: email.data.snippet,
    body: body.substring(0, 500) // First 500 chars
  };
}

// Identify which service sent the email
function identifyService(from) {
  for (const service of SERVICE_EMAILS) {
    if (from.toLowerCase().includes(service.pattern.toLowerCase())) {
      return service.name;
    }
  }
  return null;
}

// Check if email contains error keywords
function containsErrorKeywords(subject, body) {
  const text = (subject + ' ' + body).toLowerCase();
  return ERROR_KEYWORDS.some(keyword => text.includes(keyword));
}

// Determine urgency level
function determineUrgency(subject, body) {
  const text = (subject + ' ' + body).toLowerCase();
  
  if (text.includes('critical') || text.includes('down') || text.includes('failed')) {
    return '🔴 CRITICAL';
  } else if (text.includes('error') || text.includes('alert')) {
    return '🟠 ERROR';
  } else if (text.includes('warning')) {
    return '🟡 WARNING';
  }
  return '🔵 INFO';
}

// Extract email body from payload
function extractBody(payload) {
  let body = '';
  
  if (payload.body && payload.body.data) {
    body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
  } else if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body.data) {
        body += Buffer.from(part.body.data, 'base64').toString('utf-8');
      }
    }
  }
  
  return body;
}

// Send alert to Slack
async function sendSlackAlert(alert) {
  const slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
  
  if (!slackWebhookUrl) {
    console.log('No Slack webhook configured, skipping alert');
    return;
  }

  const message = {
    text: `${alert.urgency} ${alert.service} Alert`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${alert.urgency} ${alert.service} Alert`,
          emoji: true
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*From:*\n${alert.from}`
          },
          {
            type: 'mrkdwn',
            text: `*Time:*\n${alert.date}`
          }
        ]
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Subject:*\n${alert.subject}`
        }
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Preview:*\n${alert.snippet}`
        }
      },
      {
        type: 'divider'
      }
    ]
  };

  const response = await fetch(slackWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message)
  });

  if (!response.ok) {
    throw new Error(`Slack webhook failed: ${response.statusText}`);
  }
}

// Optional: Mark email as read
async function markAsRead(gmail, messageId) {
  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: {
      removeLabelIds: ['UNREAD']
    }
  });
}
