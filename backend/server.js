// Importing packages
const express = require('express')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const cors = require('cors')

// Routes
const workoutRoutes = require('./routes/workout')
const userRoutes = require('./routes/user')

dotenv.config()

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

app.use('/api/workouts/', workoutRoutes)
app.use('/api/user', userRoutes)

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


