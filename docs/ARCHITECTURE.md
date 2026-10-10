# MemoraXR System Architecture

**Project**: MemoraXR — Immersive AR/VR/WebXR Memory Palace with Spaced Repetition  
**Version**: 0.2.0 (Week 2 Milestone)

---

## 1. High-Level Architecture Diagram

```mermaid
graph TD
    User["Learner / User"] -->|Interacts with UI & 3D Scene| FE["Frontend Single Page App (SPA)"]
    
    subgraph "Frontend Layer (Browser / WebXR)"
        FE --> UI["UI Components & Screens\n(Login, Dashboard, Builder, Quiz, Progress)"]
        FE --> AF["A-Frame 3D WebXR Engine\n(Palace Scene, Camera, 3D Loci, Pulsing Hotspots)"]
        FE --> AC["API Client & Firebase SDK Wrapper\n(Local Storage + Fetch Client)"]
    end
    
    AC -->|REST API (JSON over HTTP)| BE["Backend Service (Express.js on localhost:5000)"]
    
    subgraph "Backend Layer (Node.js)"
        BE --> Routes["API Routers\n(/palaces, /concepts, /reviews, /quiz, /users)"]
        Routes --> Controllers["Controller Layer\n(Business Logic, Validation, Scoring)"]
        Controllers --> SM2["SM-2 Spaced Repetition Service\n(Intervals, Ease Factors, Scheduling)"]
        Controllers --> DB["Database Adapter Layer"]
    end
    
    subgraph "Persistence Layer"
        DB -->|Default Local-First| MockStore["In-Memory Mock Store\n(Pre-seeded CS Knowledge Domain)"]
        DB -->|When .env configured| Firestore["Google Cloud Firestore\n(NoSQL Cloud Database)"]
    end
```

---

## 2. Component Breakdown

### 2.1 Frontend Subsystem
- **HTML5 & Vanilla Modern CSS**: Custom design system leveraging glassmorphism (`backdrop-filter: blur(16px)`), modern typography (Inter & Outfit), responsive flex/grid layouts, and smooth CSS cubic-bezier micro-animations.
- **A-Frame / WebXR (v1.6.0)**:
  - Renders 3D architecture: walls, wood flooring, ceiling lighting grid, study desk, library bookshelf, central table, decorative monstera plant, and cosmic floor-to-ceiling panoramic window.
  - Interactive Cursor & Raycaster: enables hotspot clicking and hover highlighting on both desktop screens and immersive headsets.
- **Client Application Controller (`app.js`, `auth.js`, `api.js`)**:
  - Handles screen transitions between Dashboard, 3D Scene, Builder, Walkthrough, Quiz, and Progress views.
  - Features local auth state detection and fallback to mock credentials when Firebase Auth is unconfigured.

### 2.2 Backend Subsystem
- **Express.js API Engine**:
  - Modular routing architecture separating concern areas into individual controllers.
  - CORS middleware enabled for flexible cross-origin testing.
  - Static file serving allowing single-port operation (`http://localhost:5000`).
- **SM-2 Service Engine (`backend/services/sm2.js`)**:
  - Encapsulates mathematical interval progressions and ease factor updates.
  - Provides deterministic calculation used across review submissions and quiz grading.
- **Data Access Adapter (`backend/config/db.js`)**:
  - Provides unified async API signatures. Automatically routes queries to Firebase Firestore if initialized, or the comprehensive in-memory `mockStore` otherwise.

---

## 3. Data Flow: Walkthrough & Active Recall

```text
1. User enters 3D Palace -> Selects "Walkthrough Mode"
2. Camera transitions to Locus 1 ("Entrance: Binary Search")
3. Concept HUD displays mnemonic trigger ("The Golden Ratio Slicer")
4. User clicks "Test Recall / Quiz" -> Transitions to Quiz Screen
5. User submits answer -> Evaluated instantly
6. POST /api/quiz/submit -> Backend calculates SM-2 interval update
7. Concept `nextReviewDate` recalculated -> Dashboard & Progress updated
```
