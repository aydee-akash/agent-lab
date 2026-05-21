async function getRepo(){
    const response = await fetch("https://api.github.com/repos/langchain-ai/langgraph") 
    const data = await response.json()
    console.log(data.full_name)
    console.log(data.stargazers_count)

}

getRepo()
    
