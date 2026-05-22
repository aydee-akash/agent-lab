import { callModel } from "./openrouter"
import { log } from "./logger"

const tools = [{
  type: "function",
  function: {
    name: "get_current_time",
    description: "Returns the current date and time for a given IANA timezone",
    parameters: {
      type: "object",
      properties: {
        timezone: {
          type: "string",
          description: "IANA timezone like 'Asia/Kolkata' or 'America/New_York'"
        }
      },
      required: ["timezone"]
    }
  }
}]

const toolRegistry: Record<string, (args: any) => any> = {
  get_current_time: (args) =>
    new Date().toLocaleString("en-US", { timeZone: args.timezone })
}

async function run(userQuery: string) {
  const messages: any[] = [{ role: "user", content: userQuery }]
  log.user(userQuery)

  log.turn(1)
  let response = await callModel(messages, tools)
  let msg = response.choices[0].message
  messages.push(msg)

  if (msg.tool_calls) {
    for (const call of msg.tool_calls) {
      const args = JSON.parse(call.function.arguments)
      log.toolCall(call.function.name, args)
      const result = toolRegistry[call.function.name](args)
      log.toolResult(call.function.name, result)
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result)
      })
    }
    log.turn(2)
    response = await callModel(messages, tools)
    msg = response.choices[0].message
  }

  log.assistant(msg.content)
}

run("What time is it in Tokyo right now?")