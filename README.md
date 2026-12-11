# MemoraXR — AI-Powered Multimodal Learning & Memory Platform

[![Version](https://img.shields.io/badge/version-1.0.0-2563eb.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-16a34a.svg)](LICENSE)
[![Local-First](https://img.shields.io/badge/Architecture-Local--First-10b981.svg)](docs/ARCHITECTURE.md)

MemoraXR is a local-first, AI-powered study and memorization platform designed for **all learners**—combining structured hierarchical notes, force-directed knowledge graphs, adversarial Feynman fault diagnosis, a bundle-grounded AI Study Tutor, **FSRS-6** & **SM-2** spaced repetition, **Bayesian Knowledge Tracing (BKT)** mastery, multi-format/OCR note ingestion, and optional 3D WebXR Memory Palaces.

---

## Core Learning Loop

```text
Input (Notes / PDF / Word / Notion / Google Keep / Physical Note OCR + Goal)
  → Understand (Subject → Unit → Chapter → Topic Notes + Force-Directed Knowledge Graph / Mind Map)
  → Teach (Level-adaptive explanations + Bundle-grounded AI Tutor + Optional 3D Memory Palace Loci)
  → Practice & Retrieve (FSRS-6 / SM-2 Flashcards, Interleaved Drills with Hints, AI Short-Answer Grader, 100%-Mastery Tests)
  → Diagnose (Adversarial Feynman Fault Analyzer + BKT Mastery Penalties + Socratic Follow-Ups)
  → Reinforce & Adapt (Adaptive Next-Step recommendations + Streak & XP Rankings)
```

---

## Key Features

- **Local & Cloud AI Engine (Zero-Config Local Ollama + Free APIs)**
  - Automatically detects a running local **Ollama** server (`http://127.0.0.1:11434`, tested with `qwen2.5:7b` / `gemma4`) for private GPU-accelerated inference, or connects to **Google Gemini** / **Groq Cloud** via an in-app **AI Settings** modal with live connection testing.
- **Adversarial Feynman Technique Studio & BKT Mastery**
  - Explain any topic in plain words (typed or Web Speech voice dictation) with reference notes hidden.
  - Evaluates claims strictly against your notes to pinpoint **factual faults**, **contradictions**, **causal gaps**, and **unexplained jargon**, generating **Socratic follow-up questions**.
  - **Bayesian Knowledge Tracing (BKT)** updates topic mastery probability—penalizing wrong claims and rewarding verified understanding.
- **Bundle-Grounded AI Study Tutor & Short-Answer Grader**
  - Chat with an AI Tutor grounded directly in your bundle's notes across 3 modes: *Explain Clearly*, *Quiz Me (Socratic)*, and *Debug My Thinking*.
  - Grade free-text short answers against reference material with specific fault feedback and BKT updates.
- **Study Bundles, Visibility & Community Sharing**
  - Organize materials into **Bundles** with a learning goal, target depth (`beginner` / `intermediate` / `advanced`), and visibility (`private`, `unlisted` link-only via `?share=<token>`, or `global` community hub with one-click cloning).
- **Hierarchical Notes & Multi-Format Import / OCR**
  - Outline notes as **Subject → Unit → Chapter → Topic** in Markdown, or auto-split raw notes into topics and graph edges.
  - Import from `.txt`, `.md`, `.pdf` (`pdf-parse`), Word `.docx` (`mammoth` + `turndown`), **Google Keep** (`.json` / `.html` / Takeout `.zip`), **Notion** (`.zip` export), and **physical handwritten/printed notes** via `tesseract.js` OCR (or Gemini Vision when configured).
- **Force-Directed Knowledge Graph & Mind Map**
  - Interactive SVG Mind Map (hierarchical tree) and Force-Directed Concept Graph (directional edges: `prerequisite`, `causes`, `part_of`, `contrasts`) with **Prerequisite Path Tracing** and mastery/due-review indicators.
- **FSRS-6 & SM-2 Flashcards, Interleaving & Mastery Tests**
  - Switch between **FSRS-6** (`ts-fsrs`) and **SM-2** scheduling with live per-card next-interval previews on every rating button.
  - Auto-generate flashcards and diagnostic MCQs from notes, run cross-topic **Interleaved Mixed Drills** with scaffolded hints, and unlock mastery via **100%-scored Topic Tests**.
- **Genuine Telemetry, XP Points & Rankings**
  - Streaks, retention rates, mastery counts, XP points, and leaderboard rankings (`composite`, `streak`, `points`) computed strictly from real study activity.
- **3D WebXR Memory Palace + Text/Image-to-3D (`.glb`)**
  - Built-in A-Frame WebXR rooms with WASD/mouse navigation, custom decorations, and interactive 3D hotspots.
  - **Image-to-3D** reconstructs uploaded PNG/JPEG images into vertex-colored (`COLOR_0`) 3D relief `.glb` meshes locally (or via a configured Hugging Face 3D Space), and **Text-to-3D** builds binary `.glb` models from LLM primitive specs (`box`, `sphere`, `torus`, `octahedron`, `cylinder`, `cone`) or procedural presets.

---

## Technology Stack

- **Frontend:** Vanilla HTML5, CSS3, ES6+ JavaScript, [A-Frame v1.6.0](https://aframe.io/) + `aframe-extras`
- **Backend:** Node.js (`v18+`), Express.js, Multer, JWT + bcryptjs
- **AI & Spaced Repetition:** Local Ollama / Gemini / Groq, `ts-fsrs` (FSRS-6), SuperMemo-2 (`SM-2`), Bayesian Knowledge Tracing (`BKT`)
- **Ingestion & 3D:** `pdf-parse`, `mammoth`, `turndown`, `jszip`, `tesseract.js`, `pngjs`, `jpeg-js`
- **Storage:** Local-first persistent JSON store (`backend/data/store.json`), optional Firebase Auth/Firestore

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Enable Local AI (Recommended) or Free Cloud Keys
For full local GPU AI (no API key required), install [Ollama](https://ollama.com/) and run:
```bash
ollama serve
ollama pull qwen2.5:7b
```
MemoraXR auto-detects running local Ollama at `http://127.0.0.1:11434`.

Alternatively, click **AI Settings** in the app navbar or copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Supported free cloud providers:
- **Google Gemini** (`GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/))
- **Groq Cloud** (`GROQ_API_KEY` from [Groq Console](https://console.groq.com/))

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
│   ├── services/        # aiService, adaptiveService, bkt, fsrsService, importService, modelGenService, sm2, statsService, mockStore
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
