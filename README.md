# Paradigm AI Mail Agent V4
## Deploy to Vercel in 5 minutes

### What this is
A fully independent AI email agent that syncs your Gmail, drafts replies in your voice, and saves approved drafts back to Gmail — no Claude chat required.

---

### Step 1 — Install Vercel CLI
```bash
npm install -g vercel
```

### Step 2 — Deploy
```bash
cd paradigm-agent
vercel
```

Follow the prompts:
- **Set up and deploy?** → Y
- **Which scope?** → your personal account
- **Link to existing project?** → N
- **Project name?** → paradigm-ai-agent (or anything you like)
- **Directory?** → ./  (just press Enter)

Vercel will give you a URL like: `https://paradigm-ai-agent.vercel.app`

### Step 3 — Open your agent
Go to: `https://your-project.vercel.app`

Enter your Anthropic API key on the setup screen and click **Activate Agent**.

---

### How it works
- **Sync Now** → calls `/api/sync` on your Vercel server → server calls Anthropic API with Gmail MCP → returns classified emails → injected into inbox
- **Draft Reply** → calls Anthropic API directly from browser (no MCP needed, just text generation)
- **Approve** → calls `/api/draft` on your Vercel server → server calls Anthropic API with Gmail MCP → saves real Gmail draft

### Why a backend?
Gmail MCP can only be called server-side (not from a browser). Your Vercel server acts as a secure proxy — it receives your API key per-request and never stores it.

---

### Redeploying after changes
```bash
vercel --prod
```

### Custom domain (optional)
In Vercel dashboard → your project → Settings → Domains → add your domain.
