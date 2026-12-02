// Importing packages
const express = require('express')
const path = require('path')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const cors = require('cors')
const rateLimit = require('express-rate-limit')

// Load environment variables before importing routes/config that read process.env
dotenv.config({ path: path.join(__dirname, '.env') })

// Routes
const workoutRoutes = require('./routes/workout')
const userRoutes = require('./routes/user')
const chatRoutes = require('./routes/chat')

const PORT = process.env.PORT || 4000;

// express app
const app = express()

// Trust first proxy (required for Render / reverse proxies & express-rate-limit)
app.set('trust proxy', 1)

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

app.use('/api/workouts', workoutRoutes)
app.use('/api/user', userRoutes)
app.use('/api/chat', chatLimiter, chatRoutes)

// JSON 404 handler for unknown API endpoints
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' })
})

// Global error handler so clients always receive JSON
app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err)
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
})

if (!process.env.MONGO_URI || !process.env.SECRET) {
    console.error('Missing required environment variables: MONGO_URI and SECRET must be set.')
    process.exit(1)
}

// connect to db
mongoose.connect(process.env.MONGO_URI).then(() => {
    // LISTEN for request
    app.listen(PORT, () => {
        console.log(`Server is up and listening on port ${PORT} & connected to db`);
    })
})
.catch((error) => {
    console.error('Database connection failed:', error);
    process.exit(1);
})


