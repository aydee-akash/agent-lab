type Role= "system"| "user" | "assistant" | "tool"
const r1: Role ="user"
const r2: Role ="assistant"
//const r3: role ="admin" error because admin is not in the list
console.log(r1,r2)

//console.log(r1, r2)             two arguments  →  user assistant
//console.log(`${r1}, ${r2}`)     one string     →  user, assistant

type Person ={
    name: string
    nickname?:string 
}
const a: Person ={name: "Hitakshi"}
const b: Person ={name:"Hitakshi", nickname:"hit"}

console.log(a)
console.log(b)