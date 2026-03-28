export default function ScoreCard({title,value}){

	return(

		<div className="score-card">
			<h3>{title}</h3>
			<h1>{value}</h1>
		</div>

	)

}