# 🔄 Skill Swap Platform

> A peer-to-peer skill exchange platform for university students — teach what you know, learn what you need.

---

## ✨ Features

- 🔐 **Authentication** — Sign up / Sign in with name, email, age
- 🎯 **Explore Skills** — Browse skills by category (Design, Programming, Language, Business, Music)
- 🔁 **Skill Swaps** — Send & receive swap requests with real-time status tracking
- 📅 **Session Scheduling** — Set date, time, duration & Google Meet link
- 📋 **Collaborative Agenda** — Build a shared session agenda (total must match session duration exactly)
- ⭐ **Reviews & Ratings** — Rate completed sessions; average auto-recalculates from real reviews
- 💬 **Private Chat** — Real-time messaging with file attachments (PDF, images, video) & video link sharing
- 🔔 **Notifications** — Live notifications for swaps, messages, and reviews
- 💸 **Paid learning marketplace** — Tutors can set an optional hourly rate in EGP; learners see the price on skill cards. Free sessions remain supported. Payment is arranged directly between students (no in-app payment gateway is connected).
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
│   │   ├── hooks/               # feature state + server actions (useAuth, useWorkspaceData,
│   │   │                        #   useSwapRequests, useScheduling, useAgenda, useReviewFlow,
│   │   │                        #   useChat, useProfileForm, useNotificationActions, ...)
│   │   ├── services/api.js      # the only place that talks HTTP
│   │   ├── utils/               # pure helpers (meetingUrl, validators, conversations, formatters)
│   │   └── components/          # presentational UI: ui/ (design system), layout/, auth/, swaps/ ...
│   └── tests/                   # client unit tests (node:test)
│
└── server/                      # Node.js + Express backend (port 5001)
    ├── server.js                # process entry
    ├── src/
    │   ├── app.js               # Express app factory (createApp)
    │   ├── config/constants.js  # env-overridable config
    │   ├── middleware/          # auth
    │   ├── modules/<domain>/    # *.routes.js (HTTP only) + *.service.js (business rules)
    │   ├── matching/            # pure matching engine
    │   ├── persistence/         # JSON-file DB with serialized transactions
    │   └── utils/               # security, HttpError, url helpers
    ├── tests/                   # unit + API integration tests (node:test)
    ├── database.json            # JSON database
    └── uploads/                 # Chat attachments storage
```

**Layering rules:** views never call the API directly (hooks do); routes never contain business rules
(services do); services and the matching engine never touch Express or the filesystem, so they are unit-testable.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/skill-swap.git
cd skill-swap

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### Running the App

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd server
node server.js
# Server runs on http://localhost:5001
```

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
# App runs on http://localhost:5173
```

Then open **http://localhost:5173** in your browser.

---

## ✅ Testing

```bash
npm test                 # from the project root: runs server + client tests
cd server && npm test    # 43 tests: matching, meeting-link rules, security, swap service, full API flow
cd client && npm test    # 16 tests: meeting-link rules (+ client/server parity), validators, helpers
```

API tests start the real Express app on a random port against a temporary database and upload folder,
so `server/database.json` is never touched. No extra dependencies are needed.

---

## 🔑 Test Accounts

| Email | Password | Name |
|-------|----------|------|
| malakrashed660@gmail.com | malak123 | Malak Rashed |
| malakgabra660@gmail.com | malak123 | Malak Mohamed |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8 |
| Backend | Node.js, Express |
| Database | JSON flat-file |
| File Uploads | Multer |
| Styling | Pure CSS, design tokens in `client/src/index.css` (purple & white theme) |
| Tests | Node built-in test runner (`node:test`) |

---

## 📁 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/signin` | Login |
| PUT | `/api/auth/profile/:id` | Update profile |
| GET | `/api/skills` | Get all skills & users |
| GET | `/api/students` | Get all students |
| GET | `/api/matches/:studentId` | Get skill matches |
| POST | `/api/swaps` | Send swap request |
| GET | `/api/swaps/:userId` | Get user's swaps |
| PUT | `/api/swaps/:id/status` | Accept/Reject swap |
| PUT | `/api/swaps/:id/schedule` | Set meeting details |
| PUT | `/api/swaps/:id/agenda` | Update session agenda |
| PUT | `/api/swaps/:id/complete` | Mark session complete |
| POST | `/api/reviews` | Submit a review |
| GET | `/api/reviews/:userId` | Get user's reviews |
| GET | `/api/messages/:userId` | Get messages |
| POST | `/api/messages` | Send message |
| POST | `/api/messages/upload` | Upload file attachment |
| GET | `/api/notifications/:userId` | Get notifications |

---

## 🎨 Design

- Purple & white theme — change the whole palette from the tokens at the top of `client/src/index.css`
  (`--brand*`, `--accent*`); no component hard-codes a color
- Text is soft gray (`--ink`, `--ink-secondary`, `--muted`) — never near-black
- Responsive sidebar layout
- Mobile-friendly cards

## 📹 Meeting links

Paste the room link created in Google Meet (or Zoom / Teams). Links without `https://` are completed
automatically; `meet.google.com/new`, placeholders and incomplete Meet codes are rejected with a clear
message. The rules live in `server/src/modules/swaps/meetingService.js` (source of truth) and are mirrored in
`client/src/utils/meetingUrl.js` for instant form feedback; a test keeps the two in sync.

## Hybrid Business Model (Wallet)

After signing in, open **Wallet & Business** from the left navigation. The page includes wallet balance, Credits, teaching earnings, demo platform revenue, demo top-ups, Credits bundles, Premium, and transaction history.

Paid sessions are paid from the requester's in-app wallet and held until both participants confirm completion. The provider then receives 90% and the platform records 10%. Rejected/cancelled paid requests are refunded. Credits sessions reserve 10 Credits and transfer them to the provider after mutual completion.

**Payment note:** wallet top-ups are demo-only test funds. No real Visa/Mastercard payment is processed. Connect a payment gateway and verify payment webhooks on the server before production use.
