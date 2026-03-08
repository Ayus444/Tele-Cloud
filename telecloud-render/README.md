# ☁️ TeleCloud

> A Google Drive-style cloud storage web app — powered entirely by **Telegram** as the backend storage engine.

Users see a beautiful, professional file manager. Behind the scenes, every file lives in a private Telegram channel. No Telegram links are ever exposed to users — all downloads stream directly through your server.

---

## ✨ Features

- **Google Drive-like UI** — grid & list views, sidebar navigation, search
- **Telegram storage backend** — files stored in a private Telegram channel
- **Secure downloads** — files stream through your server, Telegram URLs never exposed
- **Smart categorization** — Images, Videos, Documents, Audio, Archives, Other
- **File preview** — images, videos, audio player, PDF viewer
- **Drag & drop upload** with progress bar
- **Rename, delete, restore** (trash system)
- **Bulk delete** with multi-select
- **Storage usage statistics**
- **Dark / Light mode**
- **JWT authentication**
- **Glassmorphism UI** with Framer Motion animations

---

## 🗂️ Project Structure

```
telecloud/
├── backend/             # Node.js + Express API
│   ├── models/
│   │   ├── User.js      # MongoDB user model
│   │   └── File.js      # MongoDB file metadata model
│   ├── routes/
│   │   ├── auth.js      # Login / register / me
│   │   └── files.js     # Upload / list / download / delete
│   ├── middleware/
│   │   └── auth.js      # JWT middleware
│   ├── utils/
│   │   └── telegram.js  # Telegram Bot API wrapper
│   ├── server.js        # Express app entry point
│   └── .env.example     # Environment config template
│
└── frontend/            # React app
    └── src/
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.js
        │   │   └── TopBar.js
        │   ├── ui/
        │   │   ├── FileCard.js
        │   │   └── StatsBar.js
        │   ├── modals/
        │   │   ├── UploadModal.js
        │   │   ├── PreviewModal.js
        │   │   └── RenameModal.js
        │   ├── AuthPage.js
        │   └── Dashboard.js
        ├── context/
        │   ├── AuthContext.js
        │   └── ThemeContext.js
        └── utils/
            ├── api.js
            └── helpers.js
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- A Telegram Bot + a private Telegram channel

---

### Step 1 — Create Your Telegram Bot

1. Open Telegram and message **@BotFather**
2. Send `/newbot` and follow the prompts
3. Copy your **Bot Token** (looks like `123456:ABC-DEF...`)
4. Create a **private Telegram channel**
5. Add your bot as an **Administrator** of the channel (with "Post Messages" permission)
6. Get your **Channel ID**:
   - Forward any message from your channel to **@userinfobot**
   - The ID will look like `-100xxxxxxxxxx`

---

### Step 2 — Install & Configure

```bash
# Clone / copy the project, then:
cd telecloud

# Install dependencies for both backend and frontend
npm run install:all

# Copy the .env template
npm run setup
```

Now edit `backend/.env` and fill in your values:

```env
TELEGRAM_BOT_TOKEN=123456:ABC-DEF-your-bot-token
TELEGRAM_CHANNEL_ID=-100123456789

MONGODB_URI=mongodb://localhost:27017/telecloud
# OR for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/telecloud

JWT_SECRET=change-this-to-a-long-random-string

PORT=5000
FRONTEND_URL=http://localhost:3000
```

Also create `frontend/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

---

### Step 3 — Run

```bash
# Option A: Run both together (requires concurrently)
npm install  # install root devDependencies
npm run dev

# Option B: Run separately
# Terminal 1:
npm run dev:backend

# Terminal 2:
npm run dev:frontend
```

Open **http://localhost:3000** — register an account and start uploading!

---

## 📡 API Reference

### Auth

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, get JWT |
| GET  | `/api/auth/me` | Get current user |

### Files

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/files/upload` | Upload file (multipart) |
| GET | `/api/files` | List files (with filters) |
| GET | `/api/files/stats` | Storage stats & category counts |
| GET | `/api/files/download/:id` | **Stream file to browser** |
| GET | `/api/files/preview/:id` | Stream file inline (for preview) |
| GET | `/api/files/thumbnail/:id` | Get video/document thumbnail |
| PATCH | `/api/files/:id/rename` | Rename a file |
| DELETE | `/api/files/:id` | Move to trash |
| DELETE | `/api/files/:id/permanent` | Permanently delete |
| POST | `/api/files/:id/restore` | Restore from trash |
| POST | `/api/files/bulk-delete` | Bulk delete |

---

## 🔄 How Uploads Work

```
User selects file
      ↓
Frontend sends multipart/form-data to /api/files/upload
      ↓
Multer reads file into memory buffer
      ↓
Backend calls Telegram Bot API (sendDocument / sendPhoto / sendVideo)
      ↓
Telegram stores file, returns file_id + message_id
      ↓
Backend saves metadata to MongoDB (NO file on server disk)
      ↓
Frontend shows success + updates file list
```

## 🔄 How Downloads Work

```
User clicks Download
      ↓
Frontend calls GET /api/files/download/:id
      ↓
Backend looks up telegram_file_id in MongoDB
      ↓
Backend calls Telegram getFile API → gets temporary file_path
      ↓
Backend fetches https://api.telegram.org/file/bot<TOKEN>/<file_path>
      ↓
Backend STREAMS bytes directly to user's browser
      ↓
Browser downloads the file (Content-Disposition: attachment)
```

**The user never sees a Telegram URL.**

---

## 🏗️ Production Deployment

For production:

1. Set `NODE_ENV=production` in backend `.env`
2. Build frontend: `cd frontend && npm run build`
3. Serve the `frontend/build` folder with nginx or from Express
4. Use PM2 for the backend: `pm2 start backend/server.js`
5. Use MongoDB Atlas for the database
6. Put the app behind HTTPS (required for Telegram API)

---

## ⚠️ Telegram Limits

| Limit | Value |
|-------|-------|
| Max file size via Bot API | 50 MB upload / 20 MB download via bot |
| Max file size via local Bot API server | Up to 2 GB |
| Storage | Unlimited (Telegram never deletes channel files) |

> **Note**: For files > 50 MB, you'll need to run the [Telegram Bot API Server locally](https://github.com/tdlib/telegram-bot-api). This gives you up to 2 GB file support.

---

## 🛡️ Security Notes

- All file routes require a valid JWT
- File ownership is validated on every request
- No Telegram tokens or file paths are sent to the frontend
- Rate limiting is applied to all routes
- Passwords are hashed with bcrypt

---

## 📄 License

MIT — use freely, build something great.
