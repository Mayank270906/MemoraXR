# MemoraXR — Project Status (Week 1–2 Inception)

**Date**: August 2026  
**Status Assessment**: Fresh Workspace Initialization  
**Target Milestone**: Complete Weeks 1–2 Local-First Prototype for 3-Member Team

---

## 1. Existing State & Inspection Summary
- **Repository State**: Fresh, clean directory (`/home/mayank/Desktop/Projects/MinorProject_5thSem/MemoraXR`).
- **Framework & Runtime**: Node.js `v22.22.0`, npm `10.9.4`.
- **Existing Frontend Code**: None found at start.
- **Existing Backend Code**: None found at start.
- **Existing Database / Firebase**: No pre-existing configurations or hardcoded secrets.
- **3D / WebXR Code**: None found at start.

---

## 2. What Is Being Implemented (Week 1 & 2 Deliverables)

### Member 1: Immersive / 3D Lead
- [x] **A-Frame / WebXR Environment**: Interactive 3D scene compatible with desktop browsers and WebXR headsets.
- [x] **Memory Palace Architecture**: Room geometry with 6 distinct physical loci (Entrance, Desk, Bookshelf, Table, Plant, Window).
- [x] **Camera & Navigation**: WASD keyboard movement, mouse look controls, and raycaster cursor for interaction.
- [x] **Data-Driven Hotspot System**: Pulsing 3D hotspot markers with glowing visual indicators, floating labels, and interactive HUD showing concept details.
- [x] **Sample CS Concepts**: Binary Search, TCP/IP Model, OSI 7-Layer, SQL Injection, Public Key Crypto, and Machine Learning.

### Member 2: Backend & Algorithm Lead
- [x] **Express REST API Server**: Complete endpoint suite for Users, Palaces, Concepts, Reviews, and Quizzes.
- [x] **Data Architecture**: Pluggable data layer supporting both an in-memory mock store and Firebase Firestore.
- [x] **SM-2 Spaced Repetition Engine**: Isolated calculation service supporting Ease Factor adjustments, repetition counters, and interval calculation.
- [x] **API & Database Documentation**: `docs/API_CONTRACT.md`, `docs/firestore-schema.md`, `docs/SM2_SPECIFICATION.md`.

### Member 3: Integration & UX Lead
- [x] **Glassmorphic Frontend Dashboard**: SPA with dark modern styling, responsive layouts, and rich animations.
- [x] **Authentication Flow**: Login and Register screens with state detection and dual support for mock credentials & Firebase Auth.
- [x] **Navigation & Screens**: Dashboard, Palace Selection, 3D Memory Palace, Palace Builder foundation, Walkthrough tour, Quiz mode, and Progress analytics.
- [x] **Configuration & Setup**: `.env.example`, `README.md`, `docs/ARCHITECTURE.md`, `docs/UI_WIREFRAMES.md`, `docs/WEEK1_WEEK2.md`.

---

## 3. Discovered Problems & Mitigations
- **Problem**: Missing Firebase credentials could block team members from testing locally.
  - **Mitigation**: Implemented a **Local-First Architecture** with a seamless in-memory fallback. The app runs 100% locally out-of-the-box, but connects to Firebase immediately once `.env` variables are provided.
- **Problem**: Desktop browsers without WebXR hardware might fail on advanced VR rigs.
  - **Mitigation**: Configured A-Frame with universal desktop WASD + look controls, plus click-to-teleport / locus jump navigation for maximum accessibility.

---

## 4. Next Milestones (Week 3 Roadmap)
1. Dynamic 3D palace customization (custom walls, room themes, asset imports via glTF).
2. Direct CRUD persistence between 3D builder UI and the REST API.
3. Full SM-2 scheduling loop integrated with the Quiz completion endpoint.
4. Voice / spatial audio cues at memory loci.
