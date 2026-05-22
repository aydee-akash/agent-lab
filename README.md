# agent-lab

A learning lab for building LLM agents in TypeScript, from language basics up to a
tool-using agent backed by MCP (Model Context Protocol).

## Layout

- **Root** — TypeScript fundamentals (`hello.ts`, `functions.ts`, `objects.ts`,
  `types.ts`, `async.ts`).
- **`2026-05-22/`** — the agent build-up, in order:
  1. `01-chatbot.ts` — a minimal chat loop
  2. `02-static-tool.ts` — defining and calling a static tool
  3. `03-agent-loop.ts` — the core agent loop with tool execution
  4. `04-mcp-client.ts` — talking to an MCP server
  5. `05-mcp-agent.ts` — an agent powered by MCP tools
  6. `06-final-agent.ts` — the full agent tying it together
  - `logger.ts`, `openrouter.ts` — shared helpers (logging, OpenRouter client)

## Setup

```bash
npm install
cp .env.example .env   # then add your OpenRouter API key
```

Run any example with [tsx](https://github.com/privatenumber/tsx):

```bash
npx tsx 2026-05-22/06-final-agent.ts
```

## Environment

Set `OPENROUTER_API_KEY` in `.env` (see `.env.example`).
