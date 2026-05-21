type Repo={
    name: string
    stars: number
    language: string
}
const langgraph: Repo ={
    name: "langgraph",
    stars:12300,
    language: "Python"
} 

const pydantic: Repo={
    name:"pydantic-ai",
    stars:8200,
    language: "python"
}

function describeRepo( r: Repo):   string {
return `${r.name} has ${r.stars} stars, written in ${r.language}`
}

console.log(describeRepo(langgraph))
console.log(describeRepo(pydantic))



const repo ={
    name:"langgraph",
    stars: 12300,
    language: "python"
}
console.log(repo.name)
console.log(repo.stars)