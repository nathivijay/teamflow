// import 'dotenv/config'
// import express from 'express'
// import mongoose, { Mongoose } from 'mongoose'
// import cors from 'cors'

// const app = express()

// app.use(cors({origin: process.env.CLIENT_URL}))
// app.use(express.json())

// mongoose
//     .connect(process.env.MONGO_URI)
//     .then(()=>{
//         console.log('MongoDB connected')
//         app.listen(process.env.PORT, () => 
//             console.log(`Server running on port: ${process.env.PORT}`)
//         )
//     })
//     .catch((err)=> console.error('MongoDB connection erroe: ', err.message))

// app.get('/api/health',(req,res) => {
//     res.json({status: 'all good mate'})
//     console.log('got a hit!')
// })

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { connectDB } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import { notFound, errorHandler } from './middleware/errorMiddleware.js'

const app = express()

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL }))
app.use(express.json())
app.use(morgan('dev'))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }))

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)

app.use(notFound)
app.use(errorHandler)

connectDB()
  .then(() => {
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
    )
  })
  .catch((err) => console.error('MongoDB connection error:', err.message))