// api/draft.js — Vercel serverless function
// Saves an approved reply as a Gmail draft via MCP (server-side)

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = req.headers['x-api-key'];
  if (!apiKey) return res.status(401).json({ error: 'x-api-key header required' });

  const { to, subject, body, threadId } = req.body || {};
  if (!to || !body) return res.status(400).json({ error: 'to and body are required' });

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
        max_tokens: 500,
        mcp_servers: [{
          type: 'url',
          url: 'https://gmail.mcp.claude.com/mcp',
          name: 'gmail',
        }],
        system: 'You are a Gmail assistant. Use the gmail_create_draft tool to save the email exactly as provided. Reply with just "saved" after.',
        messages: [{
          role: 'user',
          content: `Save this as a Gmail draft:\n\nTo: ${to}\nSubject: ${subject}\n${threadId ? `ThreadId: ${threadId}\n` : ''}\n${body}`,
        }],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'API error' });
    }

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('Draft error:', err);
    return res.status(500).json({ error: err.message });
  }
}
