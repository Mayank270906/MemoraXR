# MemoraXR — Multimodal Learning & Memory Platform

[![Version](https://img.shields.io/badge/version-1.0.0-2563eb.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-16a34a.svg)](LICENSE)
[![Local-First](https://img.shields.io/badge/Architecture-Local--First-10b981.svg)](docs/ARCHITECTURE.md)

MemoraXR is a local-first, multimodal study and memorization platform designed for **all learners**—combining structured notes, knowledge graphs, the Feynman technique, interleaved practice, SuperMemo-2 (SM-2) spaced repetition, active recall testing, multi-format/OCR note ingestion, and optional 3D WebXR Memory Palaces.

---

## Core Learning Loop

```text
Input (Notes / PDF / Word / Notion / Google Keep / Physical Note OCR + Goal)
  → Understand (Subject → Unit → Chapter → Topic Notes + Knowledge Graph / Mind Map)
  → Teach (Level-adaptive explanations + Optional 3D Memory Palace Loci)
  → Practice & Retrieve (SM-2 Flashcards, Interleaved Drills, 100%-Mastery Tests)
  → Diagnose (Feynman Teach-Back gap & misconception analysis)
  → Reinforce & Adapt (Adaptive Next-Step recommendations + Streak & XP Rankings)
```

---

## Key Features

- **Study Bundles & Sharing**
  - Organize materials into **Bundles** with a learning goal, target depth (`beginner` / `intermediate` / `advanced`), and visibility (`private`, `unlisted` link-only via `?share=<token>`, or `global` community hub with one-click cloning).
- **Hierarchical Notes & Multi-Format Import / OCR**
  - Outline notes as **Subject → Unit → Chapter → Topic** in Markdown.
  - Import directly from `.txt`, `.md`, `.pdf` (`pdf-parse`), Word `.docx` (`mammoth` + `turndown`), **Google Keep** (`.json` / `.html` / Takeout `.zip`), **Notion** (`.zip` export), and **physical handwritten/printed notes** via `tesseract.js` OCR (or Gemini Vision when configured).
- **Feynman Technique Studio & Level-Adaptive Explanations**
  - Explain any topic in plain words (typed or Web Speech voice dictation) with reference notes hidden; diagnoses clarity, completeness, jargon usage, and missing concepts.
  - Switch topic explanations between *Beginner*, *Standard*, and *Technical* depth with elaboration prompts.
- **Knowledge Graph & Mind Map**
  - Interactive SVG Mind Map (hierarchical tree) and Concept Graph (custom semantic links: `prerequisite`, `causes`, `part_of`, `contrasts`) color-coded by mastery and SM-2 review status.
- **Auto-Flashcards, Auto-Tests, Interleaving & SM-2**
  - Generate SM-2 flashcards and multiple-choice practice tests directly from notes.
  - Run cross-topic **Interleaved Mixed Drills** alongside **100% Mastery-Gated Topic Tests**.
- **Genuine Telemetry, XP Points & Rankings**
  - Streaks, retention rates, mastery counts, XP points, and leaderboard rankings (`composite`, `streak`, `points`) computed strictly from real study activity.
- **3D WebXR Memory Palace + Text/Image-to-3D (`.glb`)**
  - Built-in A-Frame WebXR rooms with WASD/mouse navigation, custom decorations, and interactive 3D hotspots.
  - **Image-to-3D** reconstructs uploaded PNG/JPEG images into vertex-colored (`COLOR_0`) 3D relief `.glb` meshes locally (or via a configured Hugging Face 3D Space), and **Text-to-3D** builds valid binary `.glb` models from LLM primitive specs or procedural presets.

---

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3, ES6+ JavaScript, [A-Frame v1.6.0](https://aframe.io/) + `aframe-extras`
- **Backend:** Node.js (`v18+`), Express.js, Multer, JWT + bcryptjs
- **Ingestion & 3D:** `pdf-parse`, `mammoth`, `turndown`, `jszip`, `tesseract.js`, `pngjs`, `jpeg-js`
- **Algorithms & Storage:** SuperMemo-2 (`SM-2`) engine, local-first persistent JSON store (`backend/data/store.json`), optional Firebase Auth/Firestore

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Optional: Configure Free AI / 3D Keys
MemoraXR runs out-of-the-box in offline local mode with zero API keys. To enable live LLM generation/evaluation, open **AI: Offline Mode** in the app navbar or copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Supported free providers:
- **Google Gemini** (`GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/))
- **Groq Cloud** (`GROQ_API_KEY` from [Groq Console](https://console.groq.com/))
- **Local Ollama** (`OLLAMA_URL=http://localhost:11434`, `OLLAMA_MODEL=llama3.2`)

### 3. Run Tests
```bash
npm test
```
Runs [tests/sm2.test.js](tests/sm2.test.js), [tests/api.test.js](tests/api.test.js), and [tests/revamp.test.js](tests/revamp.test.js).

### 4. Start the App
```bash
npm start
```
Open `http://localhost:5000` in your browser.

---

## Project Structure

```text
MemoraXR/
├── backend/
│   ├── config/          # Firebase & pluggable DB adapter (db.js)
│   ├── controllers/     # Bundles, Concepts, Flashcards, Quiz, Study, Users, Decorations
│   ├── middleware/      # JWT auth middleware
│   ├── routes/          # Express REST API routes (/bundles, /study, /import, /models, ...)
│   ├── services/        # aiService, adaptiveService, importService, modelGenService, sm2, statsService, mockStore
│   └── server.js        # Express application entrypoint
├── frontend/
│   ├── css/             # Clean neutral dark study UI stylesheet
│   ├── js/              # Modular SPA controllers (workspace, leaderboard, palace, flashcards, quiz, ...)
│   └── index.html       # Single Page Application shell
├── 3d_models/           # Bundled astronomy/biology GLB assets & user uploads
├── tests/               # Unit & integration test suites
├── .env.example         # Environment configuration template
├── LICENSE              # MIT License
└── package.json
```
