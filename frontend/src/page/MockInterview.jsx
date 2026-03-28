import {useState} from "react"
import axios from "axios"
import ChatBubble from "../components/ChatBubble"
import VoiceButton from "../components/VoiceButton"

export default function MockInterview(){

const [text,setText]=useState("")
const [chat,setChat]=useState([])

const send=async()=>{

	const res=await axios.post(
		"http://127.0.0.1:8000/evaluate",
		{answer:text}
	)

	setChat([
		...chat,
		{msg:text,type:"user"},
		{msg:res.data.result,type:"ai"}
	])

	setText("")

}

return(

<div className="container mock-interview">

	<h2>Mock Interview</h2>

	<div className="chat-area">
		{chat.map((c,i)=>(
			<ChatBubble key={i} msg={c.msg} type={c.type}/>
		))}
	</div>

	<div style={{display:'flex',gap:8,alignItems:'center',marginTop:12}}>
		<input className="input" value={text} onChange={(e)=>setText(e.target.value)} />
		<button className="btn" onClick={send}>Send</button>
		<VoiceButton setText={setText}/>
	</div>

</div>

)

}