# MemoraXR — Week 1 & 2 Execution Checklist

**Sprint Target**: Local-First Week 2 Prototype Delivery across all 3 team roles.

---

## Member 1 — Immersive / 3D Lead

- [x] **A-Frame / WebXR setup**: Configured A-Frame v1.6.0 with desktop look/wasd controls and WebXR compatibility.
- [x] **Basic 3D environment**: Built a 3D memory room with wood flooring, ceiling lighting, ambient lighting, walls, and horizon window.
- [x] **Camera & navigation**: Universal WASD keyboard controls, mouse cursor raycasting, and smooth locus teleportation.
- [x] **Palace skeleton**: Structured 3D room with structural elements representing physical memorization loci.
- [x] **5–8 locations**: Implemented 6 distinct physical loci:
  1. *Entrance* (Pedestal & Welcome Plinth)
  2. *Desk* (Workstation & Study Lamp)
  3. *Bookshelf* (Tall Library Archive)
  4. *Table* (Central Marble Conference Slab)
  5. *Plant* (Corner Foliage & Planter)
  6. *Window* (Panoramic Glass Horizon)
- [x] **Dummy hotspots**: Created reusable 3D pulsing spherical markers with orbital animation and floating badges.
- [x] **Dummy concept data**: Seeded with 6 Computer Science concepts (Binary Search, TCP/IP, OSI Model, SQL Injection, Asymmetric Crypto, Machine Learning).
- [x] **Hotspot interaction**: Clickable via raycaster cursor; pops up interactive glassmorphic Concept HUD with mnemonic cues.

---

## Member 2 — Backend / Algorithm Lead

- [x] **Backend structure**: Node.js + Express modular service architecture in `backend/`.
- [x] **Firestore schema**: Complete NoSQL specification in `docs/firestore-schema.md` and `firebase/firestore-schema.md`.
- [x] **User model**: Designed schema for profiles, streaks, and learning metrics.
- [x] **Palace model**: Defined schema for palace metadata, themes, and concept counters.
- [x] **Concept model**: Defined schema for spatial positions, descriptions, mnemonics, and SM-2 state.
- [x] **Review model**: Defined schema for historical review audit logging.
- [x] **Quiz model**: Defined schema for multiple choice questions, options, and explanations.
- [x] **API contract**: Full documentation of all 14 REST endpoints in `docs/API_CONTRACT.md`.
- [x] **SM-2 specification**: Mathematical specification, polynomial equations, and pseudocode in `docs/SM2_SPECIFICATION.md`.
- [x] **Local backend starts successfully**: Tested and verified on `http://localhost:5000`.

---

## Member 3 — Integration / UX Lead

- [x] **Authentication UI**: Built glassmorphic Login & Registration screens with validation and error toasts.
- [x] **Firebase Auth structure**: Modular client in `frontend/js/firebase-client.js` with fallback to local mock authentication.
- [x] **Login**: Email/password authentication flow with quick demo account button.
- [x] **Register**: New user account creation with password confirmation and validation.
- [x] **Logout**: Clear session state and return to auth gateway.
- [x] **Auth state**: Persistent local session management (`localStorage`) with navbar profile display.
- [x] **Dashboard**: Main command center with reviews due banner, streak counter, mastery bar, palace cards, and quick actions.
- [x] **Palace selection**: Palace cards with theme badges, concept counts, and launch buttons.
- [x] **Palace builder UI**: Week 2 foundation modal allowing new concepts to be positioned at loci with mnemonics.
- [x] **Walkthrough UI**: Guided Method of Loci walkthrough step-by-step with camera focus and recall testing.
- [x] **Quiz UI**: Active recall multiple choice quiz with instant feedback, score calculation, and backend SM-2 recording.
- [x] **Progress UI**: Comprehensive analytics view with retention meter, streak records, and upcoming review schedule.
