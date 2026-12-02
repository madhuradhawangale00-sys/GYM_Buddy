# GYM Buddy (Workout Buddy + AI Fitness Coach)

Full-stack MERN workout tracker integrated with an AI Fitness & Workout Coach chatbot powered by Groq.

## API Endpoints

### Workouts (JWT Protected)
- `GET /api/workouts` — Get all workouts for the authenticated user
- `POST /api/workouts` — Create a new workout
- `GET /api/workouts/:id` — Get a single workout
- `DELETE /api/workouts/:id` — Delete a workout
- `PATCH /api/workouts/:id` — Update a workout

### Auth
- `POST /api/user/signup` — Register a new account
- `POST /api/user/login` — Sign in

### AI Fitness Coach Chatbot
- `POST /api/chat/onboard` — Create or update a fitness profile & start chat session
- `GET /api/chat/history` — Load conversation history (auto-linked for logged-in users or via `visitorId`)
- `POST /api/chat/message` — Send a message and receive workout-aware AI coaching
- `DELETE /api/chat/reset` — Reset current chat session
