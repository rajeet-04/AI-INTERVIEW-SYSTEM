export default function ChatBubble({msg,type}){

	const rowClass = type === "user" ? "chat-row user" : "chat-row ai"
	const bubbleClass = type === "user" ? "chat-bubble user" : "chat-bubble ai"

	return(

		<div className={rowClass}>
			<div className={bubbleClass}>{msg}</div>
		</div>

	)

}