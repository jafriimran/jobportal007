// Importing Express in this file.
import authRoutes from "./routes/auth.js";
import User from "./models/Users.js";
import express from "express";
import connectDB from "./dbconfig.js";
import jobRoutes from "./routes/jobs.js";
import profileRoutes from "./routes/profile.js";
import companyRoutes from "./routes/company.js"; 
import applicationRoutes from "./routes/applications.js";


// this is a function returning an instance of express (to enable us to use express)
const app = express()
// We are running our server on this port, 5000. (This is where we will listen to the request)
const PORT = 5001
// This is a middleware (the thing that runs before every request)
app.use(express.json())
// This is a route handler.
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/profile", profileRoutes); 
app.use("/api/company", companyRoutes);
app.use("/api/applications", applicationRoutes);

app.get("/",(req,res)=>{
    res.json({message:"API is running"})
})
app.get("/home",(req,res)=>{
    res.json({message:"This is home."})
})
//Our app will listen to PORT 5000. If any request arrives there, it will be handled accordingly.
await connectDB();
app.listen(PORT,()=>{
    console.log("Server is running on PORT: "+ PORT)
})