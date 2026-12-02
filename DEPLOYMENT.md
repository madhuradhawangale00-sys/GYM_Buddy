# Deployment Guide (Render & Vercel)

This repository is structured as a MERN application with:
- **`backend/`**: Node.js & Express API (Deploy to **Render**)
- **`frontend/`**: React SPA (Deploy to **Vercel**)

---

## Part 1: Deploying Backend to Render

1. Go to [Render Dashboard](https://dashboard.render.com/) and click **New +** -> **Web Service**.
2. Connect your GitHub repository (`GYM_Buddy`).
3. Configure the Web Service settings:
   - **Name**: `gym-buddy-backend` (or any preferred name)
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add **Environment Variables**:
   - `PORT`: `4000` (or leave default, Render sets this automatically)
   - `MONGO_URI`: `your_mongodb_connection_string`
   - `SECRET`: `your_jwt_secret_key`
   - `GROQ_API_KEY`: `your_groq_api_key` (required for the Workout Buddy AI Coach chatbot)
5. Click **Create Web Service**.
6. Copy your deployed Render backend URL (e.g. `https://gym-buddy-backend.onrender.com`).

---

## Part 2: Deploying Frontend to Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New...** -> **Project**.
2. Import your GitHub repository (`GYM_Buddy`).
3. Configure the Project settings:
   - **Framework Preset**: `Create React App`
   - **Root Directory**: Click *Edit* and select `frontend`
4. Expand **Environment Variables** and add:
   - **Key**: `REACT_APP_API_URL`
   - **Value**: `https://your-backend-name.onrender.com` (Your Render backend URL from Part 1, without trailing slash)
5. Click **Deploy**.

---

## Notes & Verification

- **SPA Routing**: `frontend/vercel.json` ensures that direct links (e.g. `/login`, `/signup`) will not trigger 404 errors on Vercel.
- **CORS**: `backend/server.js` enables CORS so the Vercel frontend can make API calls to the Render backend safely.
- **Health Check**: Render can use `https://your-backend-name.onrender.com/api/health` for health checks.
