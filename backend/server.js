// Importing packages
const express = require('express')
const path = require('path')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const cors = require('cors')
const rateLimit = require('express-rate-limit')

// Routes
const workoutRoutes = require('./routes/workout')
const userRoutes = require('./routes/user')
const chatRoutes = require('./routes/chat')

dotenv.config({ path: path.join(__dirname, '.env') })

const PORT = process.env.PORT || 4000;

// express app
const app = express()

// middleware
app.use(cors())
app.use(express.json())
app.use((req, res, next) => {
    console.log(req.path, req.method)
    next()
})

// routes
app.get('/', (req, res) => {
    res.json({ msg: 'Welcome to GYM Buddy API' })
})

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'Backend is running' })
})

const chatLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
})

app.use('/api/workouts/', workoutRoutes)
app.use('/api/user', userRoutes)
app.use('/api/chat', chatLimiter, chatRoutes)

// connect to db
mongoose.connect(process.env.MONGO_URI).then(() => {
    // LISTEN for request
    app.listen(PORT, () => {
        console.log(`Server is up and listening on port ${PORT} & connected to db`);
    })
})
.catch((error) => {
    console.log(error);
})


