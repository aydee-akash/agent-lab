import { McpHttpClient } from "./04-mcp-client"
import { callModel } from "./openrouter"
import { log } from "./logger"
import { writeFileSync } from "node:fs"

// ─── Native tools (your own fetch wrappers) ───

async function searchHackerNews(args: any) {
  const r = await fetch(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(args.query)}&tags=story&hitsPerPage=5`)
  const data = await r.json()
  return data.hits.map((h: any) => ({ title: h.title || h.story_title, points: h.points, num_comments: h.num_comments }))
}

async function getGithubRepo(args: any) {
  const r = await fetch(`https://api.github.com/repos/${args.owner}/${args.repo}`, { headers: { "Accept": "application/vnd.github+json" } })
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  const d = await r.json()
  return { full_name: d.full_name, stars: d.stargazers_count, open_issues: d.open_issues_count, language: d.language, pushed_at: d.pushed_at }
}

async function getRecentCommits(args: any) {
  const since = new Date(Date.now() - 30 * 86400000).toISOString()
  const r = await fetch(`https://api.github.com/repos/${args.owner}/${args.repo}/commits?since=${since}&per_page=20`, { headers: { "Accept": "application/vnd.github+json" } })
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  const commits = await r.json()
  return { commits_last_30_days: commits.length, latest: commits.slice(0, 3).map((c: any) => ({ author: c.commit.author.name, date: c.commit.author.date, message: c.commit.message.split("\n")[0] })) }
}

// ─── Native tool definitions + registry ───

const nativeTools = [
  { type: "function", function: { name: "search_hackernews", description: "Search Hacker News for community sentiment about a topic.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "get_github_repo", description: "Get a repo's stars, open issues, language, last push date.", parameters: { type: "object", properties: { owner: { type: "string" }, repo: { type: "string" } }, required: ["owner", "repo"] } } },
  { type: "function", function: { name: "get_recent_commits", description: "Commit count in the last 30 days + latest commits (maintenance signal).", parameters: { type: "object", properties: { owner: { type: "string" }, repo: { type: "string" } }, required: ["owner", "repo"] } } }
]

const nativeRegistry: Record<string, (args: any) => any> = {
  search_hackernews: searchHackerNews,
  get_github_repo: getGithubRepo,
  get_recent_commits: getRecentCommits
}

// ─── Connect DeepWiki (MCP) and discover its tools ───

const deepwiki = new McpHttpClient("https://mcp.deepwiki.com/mcp")
await deepwiki.initialize()
const dwTools = (await deepwiki.listTools()).filter((t: any) => t.name === "ask_question")

// ─── Combine native + MCP into ONE tools array and ONE registry ───

const tools = [
  ...nativeTools,
  ...dwTools.map((t: any) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }))
]

const toolRegistry: Record<string, (args: any) => any> = { ...nativeRegistry }
for (const t of dwTools) toolRegistry[t.name] = (args) => deepwiki.callTool(t.name, args)

log.info(`Tools wired: ${tools.map((t: any) => t.function.name).join(", ")}`)

// ─── System prompt — 70% of quality lives here ───

const SYSTEM_PROMPT = `You are a senior tech analyst producing a comparison brief for an engineering decision.

Process:
1. Plan what data you need for each framework. Call tools in parallel when independent.
2. Gather: GitHub for maintenance (stars, commits, issues), DeepWiki for architecture, Hacker News for sentiment.
3. Synthesize a markdown brief: one section per framework, then a recommendation.

Rules:
- Prefer parallel tool calls when data is independent.
- Never invent a stat. If a fetch failed, write "data unavailable".
- Keep the brief under 600 words. The recommendation must cite specific evidence.
- Don't ask clarifying questions. Make reasonable assumptions and proceed.`

// ─── The agent loop (same as always) ───

async function runAgent(userQuery: string, maxIterations = 15) {
  const messages: any[] = [
    { role: "system", content: SYSTEM_PROMPT },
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

// ─── Run it, save the brief ───

const brief = await runAgent(
  `Compare LangGraph (langchain-ai/langgraph), Pydantic AI (pydantic/pydantic-ai), and Mastra (mastra-ai/mastra) for a TypeScript-first team of 4 building a customer support agent. For each framework give: maintenance signal (recent commits), community signal (stars + open issues + HN sentiment), and an architecture summary from its docs. End with a recommendation citing specific evidence.`
)

if (brief) {
  writeFileSync("2026-05-22/comparison-brief.md", brief)
  log.info("Saved → 2026-05-22/comparison-brief.md")
}