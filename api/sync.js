// api/sync.js — Vercel serverless function
// Fetches Gmail via Claude's native Gmail MCP integration (server-side, no CORS)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = req.headers['x-api-key'];
  if (!apiKey) return res.status(401).json({ error: 'x-api-key header required' });

  const { knownIds = [] } = req.body || {};

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'mcp-client-2025-04-04',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 8000,
        mcp_servers: [{
          type: 'url',
          url: 'https://gmail.mcp.claude.com/mcp',
          name: 'gmail',
        }],
        system: `You are a Gmail sync assistant for Brian Pate (real estate investor, Aced Homes, Seattle WA).

Steps:
1. Call gmail_search_messages with q="in:inbox -category:promotions" maxResults=15
2. For emails from real people (not automated), call gmail_read_message for full body
3. Return ONLY a raw JSON array — no markdown, no backticks, no explanation. Start response with [

Each object:
{
  "msgId": "message id",
  "threadId": "thread id",
  "account": "paradigmpate@gmail.com",
  "from": "Full Name",
  "email": "sender@email.com",
  "subject": "subject",
  "time": "Today 3:42pm",
  "body": "plain text body",
  "priority": "p1|p2|p3|p4",
  "priorityReason": "one sentence",
  "hasMeeting": true|false
}

Priority: p1=action today, p2=important not urgent, p3=FYI, p4=noise.
Skip IDs: ${JSON.stringify(knownIds.slice(-30))}
Skip: DocuSign, Authentisign, Anthropic receipts, Google alerts, USPS, bank auto-alerts, credit score.`,
        messages: [{ role: 'user', content: 'Sync inbox now. Return only the JSON array.' }],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'API error' });
    }

    const textBlocks = (data.content || []).filter(b => b.type === 'text');
    let emails = [];
    for (const block of textBlocks.reverse()) {
      try {
        const text = block.text.trim();
        const start = text.indexOf('[');
        const end = text.lastIndexOf(']');
        if (start !== -1 && end !== -1) {
          const candidate = JSON.parse(text.substring(start, end + 1));
          if (Array.isArray(candidate)) { emails = candidate; break; }
        }
      } catch (e) { continue; }
    }

    return res.status(200).json({ emails });

  } catch (err) {
    console.error('Sync error:', err);
    return res.status(500).json({ error: err.message });
  }
}
