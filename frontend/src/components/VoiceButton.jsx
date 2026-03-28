export default function VoiceButton({setText}){

	const start = () => {
		const Speech = window.SpeechRecognition || window.webkitSpeechRecognition
		if (!Speech) return
		const recognition = new Speech()
		recognition.onresult = (e) => {
			const t = e.results?.[0]?.[0]?.transcript
			if (t) setText(t)
		}
		recognition.start()
	}

	return (
		<button className="btn secondary" onClick={start} style={{marginLeft:8}}>🎤 Voice</button>
	)

}