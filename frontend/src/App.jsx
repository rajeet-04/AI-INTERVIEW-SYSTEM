import {BrowserRouter,Routes,Route} from "react-router-dom"

import Home from "./page/Home"
import MockInterview from "./page/MockInterview"
import ResumeCheck from "./page/ResumeCheck"
import Dashboard from "./page/Dashboard"
import CodingInterview from "./page/CodingInterview"
import Login from "./page/Login"

import Navbar from "./components/Navbar"

export default function App(){

return(

<BrowserRouter>

<Navbar/>

<Routes>

<Route path="/" element={<Home/>}/>
<Route path="/mock" element={<MockInterview/>}/>
<Route path="/resume" element={<ResumeCheck/>}/>
<Route path="/dashboard" element={<Dashboard/>}/>
<Route path="/coding" element={<CodingInterview/>}/>
<Route path="/login" element={<Login/>}/>

</Routes>

</BrowserRouter>

)

}