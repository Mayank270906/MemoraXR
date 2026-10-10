# MemoraXR UI Wireframes & Screen Specifications

This document outlines the layout hierarchy, component composition, and responsive structure of the MemoraXR user interface.

---

## 1. Authentication Screen (Login / Register)

```text
+-------------------------------------------------------------+
|                      [ MemoraXR Logo ]                      |
|             Immersive Memory Palace Learning                |
|                                                             |
|   +-----------------------------------------------------+   |
|   |  [ Login Tab ]            |  [ Register Tab ]       |   |
|   +-----------------------------------------------------+   |
|   |                                                     |   |
|   |  Email Address:                                     |   |
|   |  [ user@example.com                               ] |   |
|   |                                                     |   |
|   |  Password:                                          |   |
|   |  [ ••••••••••••••••                               ] |   |
|   |                                                     |   |
|   |  [ Sign In Button ]                                 |   |
|   |                                                     |   |
|   |  --- or Quick Demo Login ---                        |   |
|   |  [ Continue with Demo Account ]                     |   |
|   +-----------------------------------------------------+   |
+-------------------------------------------------------------+
```

---

## 2. Main Dashboard

```text
+-------------------------------------------------------------------------+
| [M] MemoraXR   |  Dashboard  Palaces  Quiz  Progress  | [Profile] [Logout]|
+-------------------------------------------------------------------------+
|                                                                         |
|  Welcome back, Mayank Dixit 👋                                           |
|  Your memory palace is primed for active recall today.                 |
|                                                                         |
|  +------------------+  +-------------------+  +-----------------------+ |
|  | 🔔 Today's Reviews|  | 🏆 Mastery Meter  |  | 🔥 Current Streak    | |
|  |     4 Concepts   |  |   12 of 18 Master |  |        4 Days         | |
|  |    [Review Now]  |  |    [ 66% Complete]|  |  [Keep Momentum]   | |
|  +------------------+  +-------------------+  +-----------------------+ |
|                                                                         |
|  My Memory Palaces                              [ + Create New Palace ] |
|  +--------------------------------+ +---------------------------------+ |
|  | 🏛️ Computer Science Nexus      | | 🔐 Cybersecurity & Crypto       | |
|  | 6 Concepts • Modern Study Theme| | 4 Concepts • Cyber Vault Theme  | |
|  | [ Enter 3D ]   [ Walkthrough ] | | [ Enter 3D ]   [ Walkthrough ]  | |
|  +--------------------------------+ +---------------------------------+ |
|                                                                         |
|  Recent Activity & SM-2 Timeline                                        |
|  • Reviewed "Binary Search" -> Rating 5 (Interval +6 days)              |
|  • Mastered "SQL Injection Prevention"                                  |
+-------------------------------------------------------------------------+
```

---

## 3. 3D Memory Palace Scene View

```text
+-------------------------------------------------------------------------+
| [<- Back to Dashboard]  [📍 Loci List]  [🚶 Walkthrough]  [➕ Add Concept]|
+-------------------------------------------------------------------------+
|                                                                         |
|                                                                         |
|          [Bookshelf]                   [Window / Horizon]               |
|            🔴 Hotspot                     🔴 Hotspot                   |
|                                                                         |
|                    [Table / Hub]                                        |
|                      🔴 Hotspot                                         |
|                                                                         |
|      [Desk]                                    [Plant Corner]           |
|        🔴 Hotspot                                🔴 Hotspot             |
|                                                                         |
|                                                                         |
|   +-----------------------------------------------------------------+   |
|   | 💡 CONCEPT HUD: Binary Search (Locus: Entrance)             [X] |   |
|   | Mnemonic: "The Golden Ratio Slicer"                             |   |
|   | Description: Repeatedly divides sorted array in O(log n).       |   |
|   | [ Test Recall in Quiz ]   [ Next Locus -> ]                     |   |
|   +-----------------------------------------------------------------+   |
|                                                                         |
|  WASD: Move  |  Mouse: Look around  |  Click: Interact with Hotspots    |
+-------------------------------------------------------------------------+
```

---

## 4. Palace Builder UI (Week 2 Foundation)

```text
+-------------------------------------------------------------------------+
|                      🏛️ Add Concept to Palace                           |
+-------------------------------------------------------------------------+
|                                                                         |
|  Concept Title:                                                         |
|  [ Dijkstra's Shortest Path Algorithm                                 ] |
|                                                                         |
|  Vivid Mnemonic / Spatial Hook:                                         |
|  [ The Glowing Priority Queue Compass on the Desk                     ] |
|                                                                         |
|  Palace Locus / Anchor Position:                                        |
|  [ Desk (Locus 2: x=-2.8, y=1.4, z=-2.5)                            v ] |
|                                                                         |
|  Description:                                                           |
|  [ Finds shortest path on weighted graphs using Min-Heap...           ] |
|                                                                         |
|  Topic Tags (comma separated):                                          |
|  [ Algorithms, Graphs, Greedy                                         ] |
|                                                                         |
|  [ Cancel ]                                          [ Save to Palace ] |
+-------------------------------------------------------------------------+
```

---

## 5. Walkthrough Mode (Method of Loci Tour)

```text
+-------------------------------------------------------------------------+
|  [ Exit Walkthrough ]      Step 1 of 6: Entrance      [ Auto-Tour: Off ]|
+-------------------------------------------------------------------------+
|                                                                         |
|                     [ 3D Palace Camera Centered ]                       |
|                                                                         |
|   +-----------------------------------------------------------------+   |
|   | 🏛️ Locus 1: Entrance Pedestal                                    |   |
|   | Concept: Binary Search                                          |   |
|   |                                                                 |   |
|   | Visual Hook:                                                    |   |
|   | "Imagine a laser guillotine cutting the golden phonebook..."    |   |
|   |                                                                 |   |
|   | [◀ Previous Locus]       [🧠 Test Recall]       [Next Locus ▶]   |   |
|   +-----------------------------------------------------------------+   |
+-------------------------------------------------------------------------+
```

---

## 6. Active Recall Quiz Screen

```text
+-------------------------------------------------------------------------+
|  Question 1 of 6                                    Score: 100% (1/1)   |
+-------------------------------------------------------------------------+
|                                                                         |
|  Which networking layer in the TCP/IP model handles HTTP and DNS?       |
|                                                                         |
|  ( ) A. Network Access Layer                                            |
|  ( ) B. Internet Layer                                                  |
|  ( ) C. Transport Layer                                                 |
|  (•) D. Application Layer                                               |
|                                                                         |
|  +------------------------------------------------------------------+   |
|  | ✅ Correct! HTTP, DNS, and SSH operate at the Application layer. |   |
|  | SM-2 Update: Quality 5 -> Interval increased to 6 days.          |   |
|  +------------------------------------------------------------------+   |
|                                                                         |
|  [ Next Question -> ]                                                   |
+-------------------------------------------------------------------------+
```

---

## 7. Progress & Telemetry Dashboard

```text
+-------------------------------------------------------------------------+
|  Learning Analytics & SM-2 Review Schedule                              |
+-------------------------------------------------------------------------+
|                                                                         |
|  Overall Retention Rate: 88.5%       Current Streak: 4 Days 🔥          |
|  [========================================                  ] 66% Master|
|                                                                         |
|  Upcoming SM-2 Schedule:                                                |
|  +------------------------------------------------------------------+   |
|  | Due Today (4): TCP/IP, OSI Model, Public Key Crypto, Gradient D. |   |
|  | Due Tomorrow (1): Binary Search                                  |   |
|  | Due in 5+ Days (1): SQL Injection Prevention                     |   |
|  +------------------------------------------------------------------+   |
|                                                                         |
|  Review History Audit Log:                                              |
|  • 2026-08-19: OSI 7-Layer -> Rating 4, Interval 1 day                  |
|  • 2026-08-17: TCP/IP Model -> Rating 4, Interval 3 days                |
|  • 2026-08-15: Binary Search -> Rating 5, Interval 6 days              |
+-------------------------------------------------------------------------+
```
