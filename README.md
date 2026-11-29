# Real Estate Lead MCP Server

A custom [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server, built from scratch in Node.js with the official MCP SDK. It gives Claude three tools for managing real estate leads, so an agent can add, list and qualify leads in plain conversation without needing a separate front end.

**Demo video:** https://youtu.be/LQ7Xola1Nas

## What it does

Once connected, you can talk to Claude like this:

> "Add a lead: Maria Santos, maria@example.com, budget $650,000, wants to buy in 25 days."
>
> "Show me all my leads."
>
> "Would a buyer with $300k and a 60-day timeline be a priority?"

Claude picks the right tool, calls the server, and replies with the result.

## Tools

| Tool | Inputs | What it does |
|---|---|---|
| `add_lead` | `name`, `email`, `budget` (USD), `timelineDays` | Validates the input, scores the lead automatically, and saves it with a timestamp |
| `get_leads` | none | Returns every saved lead with its status |
| `qualify_lead` | `budget`, `timelineDays` | Scores a lead without saving it and explains the result |

## Qualification rules

| Status | Rule | Meaning |
|---|---|---|
| **HOT** | Budget ≥ $500,000 **and** timeline ≤ 30 days | High priority, contact now |
| **WARM** | Budget ≥ $200,000 **and** timeline ≤ 90 days | Follow up soon |
| **COLD** | Anything else | Nurture long term |

**Design choice:** scoring is plain code, not the LLM's judgment. The same lead always gets the same status, and the rules are easy to test and change. Claude handles the conversation, and the server handles the business logic.

## How it works

```
You ──chat──▶ Claude ──MCP (stdio)──▶ index.js ──▶ leads.json
```

- **Transport:** stdio. Claude launches the server as a local process and talks to it over standard input and output.
- **Validation:** tool inputs are checked with [Zod](https://zod.dev) schemas (for example, `email` must be a valid email address) before any code runs.
- **Storage:** leads are saved to a local `leads.json` file, which is created automatically. It's gitignored, so lead data never gets committed.

## Setup

**Requirements:** Node.js 18 or newer.

```bash
git clone https://github.com/miggyreyess/mcp-realestate-server.git
cd mcp-realestate-server
npm install
```

### Connect to Claude Code

```bash
claude mcp add realestate-lead-server -- node /absolute/path/to/mcp-realestate-server/index.js
```

### Connect to Claude Desktop

Add this to `claude_desktop_config.json` (Settings → Developer → Edit Config), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "realestate-lead-server": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-realestate-server/index.js"]
    }
  }
}
```

Replace `/absolute/path/to/` with the real location of the folder on your machine.

## Tech stack

Node.js (ES modules) · `@modelcontextprotocol/sdk` · Zod · JSON file storage

## Possible next steps

- Swap the JSON file for SQLite or Airtable for multi-user access
- Add `update_lead` and `delete_lead` tools
- Make the qualification thresholds configurable
- Add automated tests for the scoring rules
