# MemoraXR — Immersive WebXR Memory Palace with Spaced Repetition (SM-2)

[![Version](https://img.shields.io/badge/version-0.2.0_(Week_2)-6366f1.svg)](docs/WEEK1_WEEK2.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-06b6d4.svg)](LICENSE)
[![Local-First](https://img.shields.io/badge/Architecture-Local--First-10b981.svg)](docs/ARCHITECTURE.md)

MemoraXR is an educational WebXR platform that combines the ancient mnemonic technique **Method of Loci (Memory Palace)** with algorithmic **Spaced Repetition (SuperMemo-2 / SM-2)**, active recall quizzes, and visual associations.

This repository represents the completed **Weeks 1–2 Local Prototype**, delivering the integrated work of all three team roles.

---

## 🏛️ Core Features (Week 1–2 Deliverables)

### 1. Immersive 3D Memory Palace (Member 1 — 3D/Immersive Lead)
- **A-Frame WebXR 3D Scene**: Operates seamlessly in standard desktop browsers (WASD + mouse look) as well as WebXR VR headsets.
- **6 Memorization Loci**: Spatial anchors built into the architectural environment:
  1. *Entrance Foyer* (Pedestal & Welcome Plinth)
  2. *Study Desk* (Workstation & Holographic Display)
  3. *Library Bookshelf* (Tall Archive Unit with Volumes)
  4. *Conference Table* (Central Marble Slab)
  5. *Greenery Corner* (Monstera Planter)
  6. *Cosmic Window* (Floor-to-ceiling glass wall)
- **Data-Driven 3D Hotspots**: Reusable pulsing markers with orbital glow rings, dynamic titles, and raycast interaction opening an interactive glassmorphic Concept HUD.
- **Seeded CS Concepts**: Binary Search, TCP/IP 4-Layer Model, OSI 7-Layer Model, SQL Injection Prevention, Public Key Cryptography, and Machine Learning Gradient Descent.

### 2. Express REST API & SM-2 Engine (Member 2 — Backend/Algorithm Lead)
- **RESTful API**: Clean endpoint structure for Users, Palaces, Concepts, Reviews, and Quizzes.
- **Local-First Data Adapter**: Seamless in-memory mock store that runs with zero configuration out of the box, with full Firestore-compatible document schemas.
- **SM-2 Engine**: Isolated mathematical service computing Ease Factors ($\ge 1.3$), repetition counts, and review intervals.
- **Documentation**: Comprehensive [API Contract](docs/API_CONTRACT.md), [Firestore Schema](docs/firestore-schema.md), and [SM-2 Specification](docs/SM2_SPECIFICATION.md).

### 3. Modern Glassmorphic SPA & Authentication (Member 3 — Integration/UX Lead)
- **UI/UX Aesthetics**: Dark glassmorphic theme with glowing accents, Inter and Outfit typography, and micro-animations.
- **Unified SPA Screens**:
  - **Login & Register**: Form validation, error handling, quick demo login button, and Firebase Auth adapter.
  - **Dashboard**: Daily review counters, mastery progress bar, streak tracker, and palace cards.
  - **3D Palace View**: Embedded WebXR scene with camera teleportation, floating HUD, and locus selector.
  - **Palace Builder Foundation**: Modal interface to anchor concepts to spatial loci with mnemonics.
  - **Guided Walkthrough**: Locus-by-locus Method of Loci memory tour with instant recall challenges.
  - **Active Recall Quiz**: Multiple-choice assessment feeding results into SM-2 scheduling.
  - **Progress Dashboard**: Learning telemetry, retention percentage, and due review queue.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, Vanilla Modern CSS (Glassmorphism), JavaScript (ES6+), [A-Frame v1.6.0](https://aframe.io/).
- **Backend**: Node.js `v22.x`, Express.js `4.19.x`, CORS, Dotenv.
- **Algorithms**: SuperMemo-2 (SM-2) Spaced Repetition Algorithm.
- **Database / Auth**: Firebase Auth & Firestore ready (runs in Local-First Mock mode when keys are omitted).

---

## 📂 Project Structure

```text
MemoraXR/
├── frontend/
│   ├── index.html               # Single Page Application entrypoint
│   ├── css/
│   │   └── style.css            # Dark glassmorphic design system
│   ├── js/
│   │   ├── app.js               # Master SPA router and state manager
│   │   ├── auth.js              # Authentication controller & session state
│   │   ├── api.js               # Frontend API wrapper
│   │   ├── palace.js            # 3D palace scene geometry & camera controls
│   │   ├── hotspots.js          # Reusable 3D pulsing hotspot system & HUD
│   │   ├── walkthrough.js       # Guided loci memory palace tour
│   │   ├── builder.js           # Palace builder UI foundation
│   │   ├── quiz.js              # Active recall MCQ quiz controller
│   │   ├── progress.js          # Telemetry & SM-2 review queue
│   │   └── firebase-client.js   # Firebase Web SDK wrapper + mock auth
│   └── assets/
│
├── backend/
│   ├── server.js                # Express server entrypoint
│   ├── routes/                  # API endpoints (/users, /palaces, /concepts, /reviews, /quiz)
│   ├── controllers/             # Business logic controllers
│   ├── services/
│   │   ├── sm2.js               # SM-2 algorithmic engine
│   │   └── mockStore.js         # Pre-seeded in-memory store
│   └── config/
│       ├── firebase.js          # Firebase Admin SDK initializer
│       └── db.js                # Database abstraction adapter
│
├── firebase/
│   ├── firebaseConfig.js        # Web client Firebase configuration boilerplate
│   └── firestore-schema.md      # Schema pointer
│
├── docs/
│   ├── API_CONTRACT.md          # Full endpoint specs & example payloads
│   ├── ARCHITECTURE.md          # System architecture diagrams & component flows
│   ├── UI_WIREFRAMES.md         # Wireframes and UI screen layouts
│   ├── SM2_SPECIFICATION.md     # SM-2 mathematical specifications & pseudocode
│   ├── WEEK1_WEEK2.md           # Team member progress checklist
│   └── firestore-schema.md      # Firestore NoSQL schema definition
│
├── tests/
│   ├── sm2.test.js              # Unit tests for SM-2 algorithm
│   └── api.test.js              # Integration tests for REST API
│
├── PROJECT_STATUS.md            # Initial status assessment
├── .env.example                 # Environment variables template
├── README.md                    # Project documentation
└── package.json                 # Node dependencies and run scripts
```

---

## 🚀 Quick Start Guide (Local Setup)

### 1. Prerequisites
- **Node.js** `v18+` (Tested on `v22.22.0`)
- **npm** `v9+`

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Automated Tests
```bash
npm test
```
*Output validates both the isolated SM-2 mathematical engine and all REST endpoints.*

### 4. Start the Application
```bash
npm start
```
*Or:*
```bash
npm run server
```

The application will start at:
- **Web UI & 3D Palace**: [`http://localhost:5000`](http://localhost:5000)
- **REST API Base**: [`http://localhost:5000/api`](http://localhost:5000/api)

---

## 🔑 Optional: Firebase Configuration

MemoraXR is built **Local-First** — it runs out of the box without Firebase credentials.

If you wish to connect your real Firebase project:
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Populate `.env` with your Firebase project keys:
   ```ini
   FIREBASE_API_KEY=your_api_key
   FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   FIREBASE_PROJECT_ID=your_project_id
   FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   FIREBASE_APP_ID=your_app_id
   ```
3. Restart the server (`npm start`).

---

## 🕹️ User Flow Walkthrough

```text
1. Open http://localhost:5000 -> Sign in (or click "Enter as Demo Explorer")
2. Dashboard -> View review count (4 Due) & Click "Computer Science Nexus"
3. 3D Memory Palace -> Look around (Mouse), Walk (WASD), Click 3D Hotspots
4. Concept HUD opens -> Read mnemonic and concept details
5. Click "Start Walkthrough" -> Step sequentially through all 6 loci
6. Click "Test Recall" / "Quiz" -> Answer questions -> View SM-2 interval updates
7. Open "Learning Progress" -> Inspect retention rate, streak, and review schedule
```

---

## 🔮 Week 3 Roadmap
1. Dynamic 3D palace customizer with movable glTF furniture assets.
2. Direct CRUD persistence between 3D builder UI and the REST API.
3. Audio cues and spatial sound for mnemonics at each locus.
4. SM-2 automatic review scheduler background daemon.
