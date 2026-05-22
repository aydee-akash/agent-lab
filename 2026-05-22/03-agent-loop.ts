import { callModel } from "./openrouter"
import { log } from "./logger"

// ─── Tool implementations (your actual code) - functions actually 

async function searchHackerNews(args: any) {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(args.query)}&tags=story&hitsPerPage=5`
  const r = await fetch(url)
  const data = await r.json()
  return data.hits.map((h: any) => ({
    title: h.title || h.story_title,
    points: h.points,
    num_comments: h.num_comments,
    url: h.url
  }))
}

async function getGithubRepo(args: any) {
  const r = await fetch(`https://api.github.com/repos/${args.owner}/${args.repo}`, {
    headers: { "Accept": "application/vnd.github+json" }
  })
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  const d = await r.json()
  return {
    full_name: d.full_name,
    description: d.description,
    stars: d.stargazers_count,
    language: d.language
  }
}

// ─── Tool definitions (what the model sees) ───

const tools = [
  {
    type: "function",
    function: {
      name: "search_hackernews",
      description: "Search Hacker News stories by keyword. Returns titles, points, and comment counts.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "Search keywords" } },
        required: ["query"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_github_repo",
      description: "Get stats for a GitHub repo: stars, language, description.",
      parameters: {
        type: "object",
        properties: {
          owner: { type: "string", description: "Repo owner, e.g. 'langchain-ai'" },
          repo: { type: "string", description: "Repo name, e.g. 'langgraph'" }
        },
        required: ["owner", "repo"]
      }
    }
  }
]

// ─── Registry: maps a tool name to its function ───

const toolRegistry: Record<string, (args: any) => any> = {
  search_hackernews: searchHackerNews,
  get_github_repo: getGithubRepo
}

// ─── THE AGENT LOOP ───

async function runAgent(userQuery: string, maxIterations = 10) {
  const messages: any[] = [
    { role: "system", content: "You are a research assistant. Use tools when needed. Call tools in parallel when independent." },
    { role: "user", content: userQuery }
  ]
  log.user(userQuery)

  for (let i = 1; i <= maxIterations; i++) {
    log.turn(i)
    const response = await callModel(messages, tools)
    const msg = response.choices[0].message
    messages.push(msg)

    // No tool calls = final answer
    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      log.assistant(msg.content)
      return msg.content
    }

    // Run all requested tools (in parallel)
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

runAgent("Find a popular Rust web framework being discussed on Hacker News, then look up its GitHub stars and main language.")