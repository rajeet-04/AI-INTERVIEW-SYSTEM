import {Link} from "react-router-dom"

export default function Navbar(){

return(

<div className="navbar">

	<h2>AI Interview System</h2>

	<div className="nav-links">
		<Link to="/">Home</Link>
		<Link to="/mock">Interview</Link>
		<Link to="/resume">Resume</Link>
		<Link to="/coding">Coding</Link>
		<Link to="/dashboard">Dashboard</Link>
		<Link to="/login">Login</Link>
	</div>

</div>

)

}