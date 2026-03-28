import {useState} from "react"
import axios from "axios"
import CodeEditor from "../components/CodeEditor"

export default function CodingInterview(){

const [code,setCode]=useState("")
const [result,setResult]=useState("")

const submit=async()=>{

const res=await axios.post(
"http://127.0.0.1:8000/code",
{code:code}
)

setResult(res.data.result)

}

return(

<div style={{padding:"40px"}}>

<h2>Live Coding Interview</h2>

<CodeEditor code={code} setCode={setCode}/>

<button onClick={submit}>
Submit Code
</button>

<p>{result}</p>

</div>

)

}