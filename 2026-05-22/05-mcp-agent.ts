import { McpHttpClient } from "./04-mcp-client"
import { callModel } from "./openrouter"
import { log } from "./logger"

// Connect to DeepWiki and discover its tools
const deepwiki = new McpHttpClient("https://mcp.deepwiki.com/mcp")
await deepwiki.initialize()
const mcpTools = await deepwiki.listTools()
log.info(`Loaded MCP tools: ${mcpTools.map((t: any) => t.name).join(", ")}`)

// Transform A: MCP schema → OpenRouter format
const tools = mcpTools.map((t: any) => ({
  type: "function",
  function: {
    name: t.name,
    description: t.description,
    parameters: t.inputSchema
  }
}))

// Transform B: registry — each tool forwards to the MCP server
const toolRegistry: Record<string, (args: any) => Promise<any>> = {}
for (const t of mcpTools) {
  toolRegistry[t.name] = (args) => deepwiki.callTool(t.name, args)
}

// ─── The EXACT same agent loop from Step 7 ───
async function runAgent(userQuery: string, maxIterations = 10) {
  const messages: any[] = [
    { role: "system", content: "You are a research assistant. Use the DeepWiki tools to answer questions about code repositories." },
    { role: "user", content: userQuery }
  ]
  log.user(userQuery)

  for (let i = 1; i <= maxIterations; i++) {
    log.turn(i)
    const response = await callModel(messages, tools)
    const msg = response.choices[0].message
    messages.push(msg)

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      log.assistant(msg.content)
      return msg.content
    }

    await Promise.all(msg.tool_calls.map(async (call: any) => {
      const args = JSON.parse(call.function.arguments)
      log.toolCall(call.function.name, args)
      try {
        const result = await toolRegistry[call.function.name](args)
        log.toolResult(call.function.name, result)
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) })
      } catch (err: any) {
        log.error(`${call.function.name} failed: ${err.message}`)
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify({ error: err.message }) })
      }
    }))
  }
  log.error("Max iterations reached")
}

runAgent("How does React's reconciliation algorithm work? Use facebook/react's docs.")
