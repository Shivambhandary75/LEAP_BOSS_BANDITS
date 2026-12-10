import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import routes from './routes.js'

const app = express()
app.use(cors({origin: process.env.CLIENT_URL}))
app.use(express.json())
app.use('/api',routes)
app.use((err,req,res,next)=>res.status(400).json({error:err.message}))
await mongoose.connect(process.env.MONGO_URI)
app.listen(process.env.PORT,()=>console.log(`API running on port ${process.env.PORT}`))
