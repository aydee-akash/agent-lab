export class McpHttpClient {
    private sessionId: string | null = null
    private nextId = 1
  
    constructor(
      private url: string,
      private authHeaders: Record<string, string> = {}
    ) {}
  
    private async rpc(method: string, params?: any) {
      const headers: any = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        ...this.authHeaders
      }
      if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId
  
      const body = { jsonrpc: "2.0", id: this.nextId++, method, params }
      const r = await fetch(this.url, { method: "POST", headers, body: JSON.stringify(body) })
  
      const sid = r.headers.get("Mcp-Session-Id")
      if (sid && !this.sessionId) this.sessionId = sid
  
      const contentType = r.headers.get("Content-Type") || ""
      if (contentType.includes("text/event-stream")) return this.parseSSE(r)
      return r.json()
    }
  
    private async parseSSE(r: Response): Promise<any> {
      const text = await r.text()
      const dataLines = text.split("\n").filter(l => l.startsWith("data:")).map(l => l.slice(5).trim())
      if (!dataLines.length) throw new Error("Empty SSE response")
      return JSON.parse(dataLines[dataLines.length - 1])
    }
  
    async initialize() {
      const res = await this.rpc("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "hitakshi-agent", version: "1.0.0" }
      })
      await this.rpc("notifications/initialized")
      return res
    }
  
    async listTools() {
      const res = await this.rpc("tools/list")
      return res.result?.tools || []
    }
  
    async callTool(name: string, args: any) {
      const res = await this.rpc("tools/call", { name, arguments: args })
      return res.result
    }
  }
  
  // ─── temporary test — delete after it works ───
  import { log } from "./logger"
  
  const client = new McpHttpClient("https://mcp.deepwiki.com/mcp")
  await client.initialize()
  const dwTools = await client.listTools()
  log.info(`DeepWiki tools: ${dwTools.map((t: any) => t.name).join(", ")}`)
  
  const answer = await client.callTool("ask_question", {
    repoName: "facebook/react",
    question: "How does useEffect cleanup work?"
  })
  console.log(JSON.stringify(answer, null, 2))