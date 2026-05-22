import { callModel, type Message } from "./openrouter"
import { log } from "./logger"
async function main() {
  const query = "What is the capital of Tamil Nadu?"
  const messages: Message[] = [{ role: "user", content: query }]

  log.user(query)
  const response = await callModel(messages)
  log.assistant(response.choices[0].message.content)
}

main()
   
