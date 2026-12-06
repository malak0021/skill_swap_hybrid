# 🔄 Skill Swap Platform

> A peer-to-peer skill exchange platform for university students — teach what you know, learn what you need.

---

## ✨ Features

- 🔐 **Authentication** — Sign up / Sign in with name, email, age (failed sign-ins are rate limited)
- 🎯 **Explore Skills** — Browse skills by category (Design, Programming, Language, Business, Music)
- 🔁 **Skill Swaps** — Send & receive swap requests with real-time status tracking
- 📅 **Session Scheduling** — Set date, time, **time zone**, duration & meeting link. The server stores the exact UTC instant and each user also sees the session in their own local time
- 📋 **Collaborative Agenda** — Add, **edit** and delete agenda topics (total must match session duration exactly)
- ⭐ **Reviews & Ratings** — Rate completed sessions; average auto-recalculates from real reviews
- 💬 **Private Chat** — Messaging with file attachments (PDF, images, video) & video links. **Chat is only allowed between users who have an accepted swap** (enforced on the server)
- 🔔 **Notifications** — Live notifications with real relative timestamps ("5 minutes ago", "Yesterday")
- 💸 **Hybrid business model** — Tutors can set an optional hourly rate in EGP; Credits and demo-wallet paid sessions are supported (no real payment gateway is connected, see below)
- 👤 **Profile Management** — Edit name, faculty, bio, age, hourly rate, skills to teach & learn
- 🚪 **Logout Modal** — Confirmation dialog before signing out

---

## 🏗️ Project Structure

```
skill-swap/
├── client/                      # React + Vite frontend (port 5173)
│   ├── src/
│   │   ├── App.jsx              # Composition root only — wires hooks to views (no business logic)
│   │   ├── config/              # constants (timeouts, storage keys, limits, tab ids)
│   │   ├── hooks/               # feature state + server actions
│   │   ├── services/api.js      # the only place that talks HTTP
│   │   ├── utils/               # pure helpers (meetingUrl, validators, conversations, formatters, timezones)
│   │   └── components/          # presentational UI: ui/ (design system), layout/, auth/, swaps/ ...
│   └── tests/                   # client unit tests (node:test)
│
└── server/                      # Node.js + Express backend (port 5001)
    ├── server.js                # process entry (loads server/.env, then starts the app)
    ├── .env.example             # template for server/.env (placeholders only)
    ├── src/
    │   ├── app.js               # Express app factory (createApp)
    │   ├── config/constants.js  # env-based config (the app refuses to start without SKILL_SWAP_SECRET)
    │   ├── middleware/          # auth + login rate limiter
    │   ├── modules/<domain>/    # *.routes.js (HTTP only) + *.service.js (business rules)
    │   ├── matching/            # pure matching engine
    │   ├── persistence/         # JSON-file DB with serialized transactions
    │   └── utils/               # security, timezone, HttpError, url helpers
    ├── tests/                   # unit + API integration tests (node:test)
    ├── database.json            # JSON database
    └── uploads/                 # Chat attachments storage
```

**Layering rules:** views never call the API directly (hooks do); routes never contain business rules
(services do); services and the matching engine never touch Express or the filesystem, so they are unit-testable.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 22 LTS recommended** (the client toolchain, Vite 8 / Oxlint, requires Node `^20.19.0` or `>=22.12.0`; the server needs Node 20.12+ to load `.env` files)
- npm

### Installation

```bash
git clone https://github.com/malak0021/skill_swap_hybrid.git
cd skill_swap_hybrid

# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

### Environment variables (required)

The server **will not start** without a signing secret for session tokens. There is no default value.

1. Create the file `server/.env` by copying the template:
   ```bash
   cd server
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   ```
2. Generate a long random secret:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. Paste the output into `server/.env` as the value of `SKILL_SWAP_SECRET`.

| Variable | Required | Description |
|----------|----------|-------------|
| `SKILL_SWAP_SECRET` | **Yes** | Secret (32+ characters) used to sign session tokens. Changing it signs every user out. |
| `PORT` | No | API port, default `5001`. |
| `SKILL_SWAP_DB_FILE` | No | Override the JSON database path. |
| `SKILL_SWAP_UPLOAD_DIR` | No | Override the attachments folder. |
| `VITE_API_BASE_URL` | No (client) | API base URL for the client, default `http://localhost:5001/api`. Put it in `client/.env.local`. |

`server/.env` is ignored by Git. **Never commit it.**

### Running the App

Open **two terminals**:

**Terminal 1 — Backend (from the `server` folder):**
```bash
npm start        # same as: node server.js
# Server runs on http://localhost:5001
```

**Terminal 2 — Frontend (from the `client` folder):**
```bash
npm run dev
# App runs on http://localhost:5173
```

Then open **http://localhost:5173** in your browser. There is no database migration step: the JSON database is created and upgraded automatically on startup.

---

## ✅ Testing

```bash
npm test                 # from the project root: runs server + client tests
cd server && npm test    # server tests (matching, meeting links, security, swaps, chat rules, time zones, rate limiting, full API flow)
cd client && npm test    # client tests (meeting links, validators, conversations, relative time)
```

API tests start the real Express app on a random port against a temporary database and upload folder,
so `server/database.json` is never touched. Tests set their own throw-away secret; you do not need a `.env` to run them.

---

## 🔑 Accounts

Create an account with **Create Account** on the sign-in screen. `server/database.json` contains
development seed users; their credentials are intentionally not listed here. Do not use that file with real user data.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8 |
| Backend | Node.js, Express 5 |
| Database | JSON flat-file |
| File Uploads | Multer |
| Styling | Pure CSS, design tokens in `client/src/index.css` (purple & white theme) |
| Tests | Node built-in test runner (`node:test`) |

---

## 📁 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/signin` | Login (429 after repeated failures) |
| PUT | `/api/auth/profile/:id` | Update profile |
| GET | `/api/skills` | Get all skills & users |
| GET | `/api/students` | Get all students |
| GET | `/api/matches/:studentId` | Get skill matches |
| POST | `/api/swaps` | Send swap request |
| GET | `/api/swaps/:userId` | Get user's swaps |
| PUT | `/api/swaps/:id/status` | Accept/Reject swap |
| PUT | `/api/swaps/:id/schedule` | Set date, time, `sessionTimeZone`, duration, meeting link |
| PUT | `/api/swaps/:id/agenda` | Replace the session agenda (add / edit / delete topics) |
| PUT | `/api/swaps/:id/complete` | Mark session complete |
| POST | `/api/reviews` | Submit a review |
| GET | `/api/reviews/:userId` | Get user's reviews |
| GET | `/api/messages/:userId` | Get messages |
| POST | `/api/messages` | Send message (403 unless an accepted swap exists between the two users) |
| POST | `/api/messages/upload` | Upload file attachment |
| GET | `/api/notifications/:userId` | Get notifications (each has `createdAt`) |
| GET/POST | `/api/wallet/...` | Demo wallet, Credits bundles, Premium |

---

## 🎨 Design

- Purple & white theme — change the whole palette from the tokens at the top of `client/src/index.css`
- Text is soft gray (`--ink`, `--ink-secondary`, `--muted`) — never near-black
- Responsive sidebar layout, mobile-friendly cards

## 🔒 Security notes

- Session tokens are signed with `SKILL_SWAP_SECRET` (required, no default).
- Failed sign-ins are limited to 5 per account+IP and 20 per IP in 15 minutes (HTTP 429 with `Retry-After`). The limiter is in memory, so it resets when the server restarts and is per process.
- Chat is restricted server-side to users with an accepted swap.

## 📹 Meeting links

Paste the room link created in Google Meet (or Zoom / Teams). Links without `https://` are completed
automatically; `meet.google.com/new`, placeholders and incomplete Meet codes are rejected with a clear
message. The rules live in `server/src/modules/swaps/meetingService.js` (source of truth) and are mirrored in
`client/src/utils/meetingUrl.js` for instant form feedback; a test keeps the two in sync.

## Hybrid Business Model (Wallet)

After signing in, open **Wallet & Business** from the left navigation. The page includes wallet balance, Credits, teaching earnings, demo platform revenue, demo top-ups, Credits bundles, Premium, and transaction history.

Paid sessions are paid from the requester's in-app wallet and held until both participants confirm completion. The provider then receives 90% and the platform records 10%. Rejected/cancelled paid requests are refunded. Credits sessions reserve 10 Credits and transfer them to the provider after mutual completion.

**Payment note:** wallet top-ups are demo-only test funds. No real Visa/Mastercard payment is processed. Connect a payment gateway and verify payment webhooks on the server before production use.