import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "leads.json");

function loadLeads() {
  if (!existsSync(DB_PATH)) return [];
  return JSON.parse(readFileSync(DB_PATH, "utf-8"));
}

function saveLeads(leads) {
  writeFileSync(DB_PATH, JSON.stringify(leads, null, 2));
}

// Score a lead based on budget and timeline
function qualifyLead(budget, timelineDays) {
  if (budget >= 500000 && timelineDays <= 30) return "HOT";
  if (budget >= 200000 && timelineDays <= 90) return "WARM";
  return "COLD";
}

const server = new McpServer({
  name: "realestate-lead-server",
  version: "1.0.0",
});

// Tool 1: Get all leads
server.tool("get_leads", "Get all real estate leads", {}, async () => {
  const leads = loadLeads();

  if (leads.length === 0) {
    return {
      content: [{ type: "text", text: "No leads found." }],
    };
  }

  const formatted = leads
    .map(
      (lead, i) =>
        `Lead #${i + 1}
  Name: ${lead.name}
  Email: ${lead.email}
  Budget: $${lead.budget.toLocaleString()}
  Timeline: ${lead.timelineDays} days
  Status: ${lead.status}
  Added: ${lead.timestamp}`
    )
    .join("\n\n");

  return {
    content: [{ type: "text", text: formatted }],
  };
});

// Tool 2: Add a new lead
server.tool(
  "add_lead",
  "Add a new real estate lead",
  {
    name: z.string().describe("Full name of the lead"),
    email: z.string().email().describe("Email address"),
    budget: z.number().describe("Budget in USD"),
    timelineDays: z.number().describe("How many days until they want to buy"),
  },
  async ({ name, email, budget, timelineDays }) => {
    const status = qualifyLead(budget, timelineDays);

    const lead = {
      name,
      email,
      budget,
      timelineDays,
      status,
      timestamp: new Date().toISOString(),
    };

    const leads = loadLeads();
    leads.push(lead);
    saveLeads(leads);

    return {
      content: [
        {
          type: "text",
          text: `Lead added successfully!\nName: ${name}\nStatus: ${status}\nBudget: $${budget.toLocaleString()}\nTimeline: ${timelineDays} days`,
        },
      ],
    };
  }
);

// Tool 3: Qualify a lead manually
server.tool(
  "qualify_lead",
  "Score a lead as HOT, WARM, or COLD based on budget and timeline",
  {
    budget: z.number().describe("Budget in USD"),
    timelineDays: z.number().describe("Days until they want to buy"),
  },
  async ({ budget, timelineDays }) => {
    const status = qualifyLead(budget, timelineDays);

    const explanation = {
      HOT: "Budget is $500k+ and timeline is within 30 days — high priority.",
      WARM: "Budget is $200k+ and timeline is within 90 days — follow up soon.",
      COLD: "Budget or timeline doesn't meet priority thresholds — nurture long-term.",
    };

    return {
      content: [
        {
          type: "text",
          text: `Lead Status: ${status}\n${explanation[status]}`,
        },
      ],
    };
  }
);

// Start the server using stdio transport (how Claude connects to it)
const transport = new StdioServerTransport();
await server.connect(transport);
