const C = {
    reset: "\x1b[0m", dim: "\x1b[2m",
    cyan: "\x1b[36m", green: "\x1b[32m", yellow: "\x1b[33m",
    magenta: "\x1b[35m", red: "\x1b[31m", blue: "\x1b[34m", gray: "\x1b[90m"
  }
  
  export const log = {
    turn: (n: number) =>
      console.log(`\n${C.dim}━━━━━━━━━━ TURN ${n} ━━━━━━━━━━${C.reset}`),
    user: (text: string) =>
      console.log(`${C.cyan}USER:${C.reset} ${text}`),
    assistant: (text: string | null) =>
      console.log(`${C.green}ASSISTANT:${C.reset} ${text ?? ""}`),
    thinking: (text: string) =>
      console.log(`${C.gray}${text}${C.reset}`),
    toolCall: (name: string, args: any) => {
      const preview = JSON.stringify(args).slice(0, 80)
      console.log(`  ${C.yellow}↗ ${name}${C.reset}(${preview})`)
    },
    toolResult: (name: string, result: any) => {
      const preview = (typeof result === "string" ? result : JSON.stringify(result))
        .slice(0, 120).replace(/\n/g, " ")
      console.log(`  ${C.magenta}✓ ${name}${C.reset} ${C.dim}→ ${preview}...${C.reset}`)
    },
    error: (text: string) =>
      console.log(`${C.red}✗ ${text}${C.reset}`),
    info: (text: string) =>
      console.log(`${C.blue}ℹ ${text}${C.reset}`),
  }