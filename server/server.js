import 'dotenv/config'
import express from 'express'
import mongoose, { Mongoose } from 'mongoose'
import cors from 'cors'

const app = express()

app.use(cors({origin: process.env.CLIENT_URL}))
app.use(express.json())

mongoose
    .connect(process.env.MONGO_URI)
    .then(()=>{
        console.log('MongoDB connected')
        app.listen(process.env.PORT, () => 
            console.log(`Server running on port: ${process.env.PORT}`)
        )
    })
    .catch((err)=> console.error('MongoDB connection erroe: ', err.message))

app.get('/api/health',(req,res) => {
    res.json({status: 'all good mate'})
    console.log('got a hit!')
})