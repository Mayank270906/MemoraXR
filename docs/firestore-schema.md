# MemoraXR Firestore Data Schema

This document formalizes the Cloud Firestore NoSQL schema for the MemoraXR platform.

---

## Collections Overview

```text
users/{userId}
  ├── palaces/{palaceId}
  └── (root) concepts/{conceptId}
  └── (root) reviews/{reviewId}
  └── (root) quizzes/{quizId}
```

---

## 1. Collection: `users`
- **Path**: `users/{userId}`
- **Purpose**: Stores user profile details, authentication ties, and overarching learning telemetry.

### Document Fields:
| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique User ID (matches Firebase Auth UID) |
| `name` | `string` | Display name of the user |
| `email` | `string` | User's registered email |
| `avatar` | `string` | URL to profile picture or avatar icon |
| `createdAt` | `timestamp / ISO string` | Account creation timestamp |
| `stats.conceptsLearned` | `number` | Total number of concepts added or studied |
| `stats.conceptsMastered` | `number` | Concepts with $\ge 4$ successful SM-2 repetitions |
| `stats.currentStreak` | `number` | Consecutive days with completed reviews |
| `stats.longestStreak` | `number` | Record consecutive daily review streak |
| `stats.totalReviews` | `number` | Total review submissions logged |
| `stats.retentionRate` | `number` | Percentage recall accuracy ($0 - 100$) |

### Example Document:
```json
{
  "id": "user_001",
  "name": "Mayank Dixit",
  "email": "mayank@memoraxr.local",
  "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
  "createdAt": "2026-08-01T08:00:00.000Z",
  "stats": {
    "conceptsLearned": 18,
    "conceptsMastered": 12,
    "currentStreak": 4,
    "longestStreak": 9,
    "totalReviews": 47,
    "retentionRate": 88.5
  }
}
```

---

## 2. Collection: `palaces`
- **Path**: `palaces/{palaceId}`
- **Purpose**: Represents an individual 3D Memory Palace environment.

### Document Fields:
| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique Palace ID |
| `userId` | `string` | Owner User UID |
| `name` | `string` | Title of the memory palace (e.g., "Computer Networks") |
| `description` | `string` | Summary of the knowledge domain contained |
| `theme` | `string` | 3D room asset theme (`modern_study`, `cyber_vault`, etc.) |
| `conceptCount` | `number` | Total concepts anchored in this palace |
| `createdAt` | `timestamp / ISO string` | Creation timestamp |
| `updatedAt` | `timestamp / ISO string` | Last modification timestamp |

### Example Document:
```json
{
  "id": "palace_001",
  "userId": "user_001",
  "name": "Computer Science Nexus",
  "description": "Foundational networking, algorithms, and security architecture mapped to a modernist executive study.",
  "theme": "modern_study",
  "conceptCount": 6,
  "createdAt": "2026-08-05T10:00:00.000Z",
  "updatedAt": "2026-08-18T14:30:00.000Z"
}
```

---

## 3. Collection: `concepts`
- **Path**: `concepts/{conceptId}`
- **Purpose**: Stores individual educational units anchored at specific 3D loci within a palace, alongside their SM-2 scheduling parameters.

### Document Fields:
| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique Concept ID |
| `palaceId` | `string` | Foreign key referencing the parent Palace |
| `userId` | `string` | Foreign key referencing the owner User |
| `title` | `string` | Concept headline (e.g., "Binary Search") |
| `mnemonic` | `string` | Vivid mental association or visual hook |
| `location` | `string` | Semantic locus identifier (`entrance`, `desk`, `bookshelf`, `table`, `plant`, `window`) |
| `position` | `map / object` | 3D spatial coordinates `{ x: number, y: number, z: number }` |
| `description` | `string` | Core summary explanation |
| `notes` | `string` | In-depth breakdown, code snippets, or key properties |
| `imageUrl` | `string` | Visual association image URL |
| `tags` | `array of string` | Topic categories |
| `sm2.repetitions` | `number` | Consecutive successful recall repetitions ($0, 1, 2, \dots$) |
| `sm2.easeFactor` | `number` | Difficulty multiplier ($\ge 1.3$, default $2.5$) |
| `sm2.interval` | `number` | Days until next scheduled review |
| `sm2.lastReviewed` | `timestamp / ISO string / null` | Timestamp of latest review |
| `sm2.nextReviewDate` | `timestamp / ISO string` | Timestamp when next review is due |
| `createdAt` | `timestamp / ISO string` | Creation timestamp |
| `updatedAt` | `timestamp / ISO string` | Last modification timestamp |

### Example Document:
```json
{
  "id": "concept_001",
  "palaceId": "palace_001",
  "userId": "user_001",
  "title": "Binary Search",
  "mnemonic": "The Golden Ratio Slicer",
  "location": "entrance",
  "position": { "x": -3.2, "y": 1.5, "z": 3.0 },
  "description": "A logarithmic search algorithm that repeatedly divides a sorted array in half in O(log n) time.",
  "notes": "Requires strictly sorted input. Use m = l + (r-l)/2 to prevent integer overflow.",
  "imageUrl": "https://images.unsplash.com/photo-1509228468518-180dd4864904",
  "tags": ["Algorithms", "Search", "Divide-and-Conquer"],
  "sm2": {
    "repetitions": 3,
    "easeFactor": 2.5,
    "interval": 6,
    "lastReviewed": "2026-08-15T09:00:00.000Z",
    "nextReviewDate": "2026-08-21T09:00:00.000Z"
  },
  "createdAt": "2026-08-05T10:15:00.000Z",
  "updatedAt": "2026-08-15T09:00:00.000Z"
}
```

---

## 4. Collection: `reviews`
- **Path**: `reviews/{reviewId}`
- **Purpose**: Append-only audit log recording every spaced repetition recall attempt.

### Document Fields:
| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique Review ID |
| `userId` | `string` | User who performed the review |
| `conceptId` | `string` | Referenced Concept ID |
| `quality` | `number` | User recall rating ($0 - 5$) |
| `repetitions` | `number` | Resulting repetition count |
| `easeFactor` | `number` | Resulting ease factor |
| `interval` | `number` | Resulting interval (days) |
| `reviewedAt` | `timestamp / ISO string` | Submission timestamp |

---

## 5. Collection: `quizzes`
- **Path**: `quizzes/{quizId}`
- **Purpose**: Multiple-choice and active-recall questions mapped to concepts.

### Document Fields:
| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique Quiz ID |
| `conceptId` | `string` | Concept tested |
| `question` | `string` | Question prompt text |
| `questionType` | `string` | `multiple-choice` or `cloze` |
| `options` | `array of string` | Choices displayed to the learner |
| `correctAnswerIndex` | `number` | Index of the correct choice ($0$-based) |
| `explanation` | `string` | Pedagogical rationale shown post-answer |
