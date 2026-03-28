import {useState} from "react"
import axios from "axios"

export default function Login(){

const [username,setUsername]=useState("")
const [password,setPassword]=useState("")

const login=async()=>{

await axios.post(
"http://127.0.0.1:8000/login",
{username,password}
)

}

return (

	<div className="container login-page">

		<h2 className="page-title">Login</h2>

		<div style={{display:'flex',flexDirection:'column',gap:12,maxWidth:360}}>
			<input className="input" placeholder="Username" onChange={(e)=>setUsername(e.target.value)} />
			<input className="input" type="password" placeholder="Password" onChange={(e)=>setPassword(e.target.value)} />
			<button className="btn" onClick={login}>Login</button>
		</div>

	</div>

);

}