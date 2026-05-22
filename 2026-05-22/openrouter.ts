import "dotenv/config"

export type Message = {
  role: "system" | "user" | "assistant" | "tool"
  content: string | null
  tool_calls?: any[]
  tool_call_id?: string
}

export async function callModel(messages: Message[], tools?: any[]) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "minimax/minimax-m2.7",
      messages,
      tools,
      tool_choice: tools ? "auto" : undefined
    })
  })
  if (!r.ok) throw new Error(`OpenRouter ${r.status}: ${await r.text()}`)
  return r.json()
}