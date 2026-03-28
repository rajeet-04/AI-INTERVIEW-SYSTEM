import Editor from "@monaco-editor/react"

export default function CodeEditor({code,setCode}){

	return(
		<div className="code-editor">
			<Editor
				height="400px"
				defaultLanguage="python"
				value={code}
				onChange={(value)=>setCode && setCode(value)}
				theme="vs-dark"
			/>
		</div>
	)

}