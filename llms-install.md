# Installing the MIND MCP server (for AI agents such as Cline)

MIND gives an agent persistent knowledge-graph memory: load context at session start, search before answering, remember outcomes, and work the user's CRM, projects, to-dos, documents and email.

## 1. Get an API key

The user needs a MIND API key (it starts with `mind_`). They create one at https://www.m-i-n-d.ai → Settings → Developer → API Keys. Ask the user for it; never invent one.

## 2. Add the server

Requires Node.js 18 or later. Add this to the MCP settings file (for Cline: `cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "mind": {
      "command": "npx",
      "args": ["-y", "@astramindapp/mcp-server"],
      "env": {
        "MIND_API_KEY": "mind_your_key_here"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

`MIND_BASE_URL` is optional and defaults to `https://m-i-n-d.ai`.

No local install is needed if the client supports remote servers: point it at `https://www.m-i-n-d.ai/mcp` (Streamable HTTP, OAuth sign-in).

## 3. Check it works

Call `mind_context`. It returns the user's identity, rules, priorities and recent activity. Then call `mind_query` with a question about the user's work. A 401 error means the key is wrong or revoked.

## 4. How to use it each session

1. Start: `mind_context`.
2. Before asserting anything about the user's world: `mind_query`.
3. After non-trivial work: `mind_remember` (type `entry`, private).

`feed_post` publishes to the user's public feed; use it only when the user explicitly asks to post.
