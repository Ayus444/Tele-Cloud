# 🚀 Deploying TeleCloud on Render

This guide walks you through deploying TeleCloud as two Render services:
- **Backend** → Render Web Service (Node.js)
- **Frontend** → Render Static Site (React)

---

## Prerequisites

- A [Render account](https://render.com) (free tier works)
- A [MongoDB Atlas](https://cloud.mongodb.com) free cluster
- A Telegram Bot token + private channel ID (see main README)
- Your project pushed to a **GitHub or GitLab repo**

---

## Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/telecloud.git
git push -u origin main
```

---

## Step 2 — Deploy the Backend (Web Service)

1. Go to [render.com](https://render.com) → **New +** → **Web Service**
2. Connect your GitHub repo
3. Configure:

| Setting | Value |
|---------|-------|
| **Name** | `telecloud-api` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |
| **Instance Type** | Free |

4. Add these **Environment Variables**:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `TELEGRAM_BOT_TOKEN` | `your_bot_token` |
| `TELEGRAM_CHANNEL_ID` | `-100xxxxxxxxx` |
| `MONGODB_URI` | `mongodb+srv://...` (from Atlas) |
| `JWT_SECRET` | *(click "Generate" for a random value)* |
| `FRONTEND_URL` | *(leave blank for now — fill after frontend deploys)* |

5. Click **Create Web Service** — wait for deploy to finish
6. Copy your backend URL: `https://telecloud-api.onrender.com`
7. Go back → **Environment** → add `FRONTEND_URL` = your frontend URL (Step 3)

---

## Step 3 — Deploy the Frontend (Static Site)

1. Go to Render → **New +** → **Static Site**
2. Connect the same GitHub repo
3. Configure:

| Setting | Value |
|---------|-------|
| **Name** | `telecloud-frontend` |
| **Root Directory** | `frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `build` |

4. Add **Environment Variable**:

| Key | Value |
|-----|-------|
| `REACT_APP_API_URL` | `https://telecloud-api.onrender.com/api` |

5. Under **Redirects/Rewrites**, add:
   - Source: `/*`
   - Destination: `/index.html`
   - Action: `Rewrite`
   *(This enables React Router to work on page refresh)*

6. Click **Create Static Site**

---

## Step 4 — Link Backend ↔ Frontend

1. Once both are deployed, copy your frontend URL (e.g. `https://telecloud-frontend.onrender.com`)
2. Go to your **backend service** on Render → **Environment**
3. Set `FRONTEND_URL` = `https://telecloud-frontend.onrender.com`
4. Click **Save Changes** — Render will redeploy the backend automatically

---

## Step 5 — Test It

Open your frontend URL → register → upload a file → download it. ✅

---

## Using `render.yaml` (Blueprint — Automated)

If you want to deploy both services in one click:

1. The `render.yaml` file is already in the root of this project
2. Go to Render → **New +** → **Blueprint**
3. Connect your repo — Render will read `render.yaml` and create both services
4. You'll be prompted to fill in the secret env vars

---

## MongoDB Atlas Setup (Free)

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a free **M0** cluster
3. Create a database user with a password
4. Under **Network Access** → Add IP → **Allow access from anywhere** (`0.0.0.0/0`)
5. Click **Connect** → **Drivers** → copy the connection string
6. Replace `<password>` in the string and paste into Render's `MONGODB_URI`

---

## ⚠️ Render Free Tier Notes

| Limitation | Detail |
|------------|--------|
| **Sleep after inactivity** | Free web services sleep after 15 min of no traffic. First request after sleep takes ~30s. Upgrade to paid ($7/mo) to avoid this. |
| **Static sites** | Always free, no sleep |
| **Build minutes** | 500 free minutes/month |
| **Bandwidth** | 100 GB/month free |

### Fix the sleep issue (free tier)
Add a simple uptime service like [UptimeRobot](https://uptimerobot.com) to ping `https://telecloud-api.onrender.com/health` every 5 minutes.

---

## Environment Variables Summary

### Backend (`telecloud-api`)
```
NODE_ENV=production
PORT=10000
TELEGRAM_BOT_TOKEN=<your token>
TELEGRAM_CHANNEL_ID=<your channel id>
MONGODB_URI=<your atlas URI>
JWT_SECRET=<random secret>
FRONTEND_URL=https://telecloud-frontend.onrender.com
```

### Frontend (`telecloud-frontend`)
```
REACT_APP_API_URL=https://telecloud-api.onrender.com/api
```

---

## Troubleshooting

**CORS errors in browser console**
→ Make sure `FRONTEND_URL` on the backend exactly matches your frontend Render URL (no trailing slash)

**"Failed to load files" after login**
→ Check that `REACT_APP_API_URL` ends with `/api`

**Backend sleeping / slow first load**
→ Add UptimeRobot ping or upgrade to a paid instance

**MongoDB connection failed**
→ Check Atlas Network Access — IP must allow `0.0.0.0/0`

**Telegram upload failing**
→ Make sure your bot is an Admin in the channel and `TELEGRAM_CHANNEL_ID` starts with `-100`
