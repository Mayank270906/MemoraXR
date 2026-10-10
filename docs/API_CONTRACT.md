# MemoraXR REST API Contract

**Version**: 0.2.0 (Week 2 Milestone)  
**Base URL**: `http://localhost:5000/api`  
**Content-Type**: `application/json`

---

## Table of Endpoints

1. [Users](#1-users)
   - `GET /api/users/:userId`
2. [Palaces](#2-palaces)
   - `GET /api/palaces`
   - `GET /api/palaces/:palaceId`
   - `POST /api/palaces`
   - `PUT /api/palaces/:palaceId`
   - `DELETE /api/palaces/:palaceId`
3. [Concepts](#3-concepts)
   - `GET /api/palaces/:palaceId/concepts`
   - `POST /api/palaces/:palaceId/concepts`
   - `PUT /api/concepts/:conceptId`
   - `DELETE /api/concepts/:conceptId`
4. [Reviews & Spaced Repetition](#4-reviews--spaced-repetition)
   - `GET /api/reviews/due`
   - `POST /api/reviews`
5. [Quizzes](#5-quizzes)
   - `GET /api/quiz/questions`
   - `POST /api/quiz/submit`

---

## 1. Users

### `GET /api/users/:userId`
Retrieves a user profile and learning metrics.

#### Request:
- **Params**: `userId` (string)

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "user": {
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
}
```

---

## 2. Palaces

### `GET /api/palaces`
Lists memory palaces, optionally filtered by `userId`.

#### Request:
- **Query**: `userId` (optional string)

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "count": 3,
  "palaces": [
    {
      "id": "palace_001",
      "userId": "user_001",
      "name": "Computer Science Nexus",
      "description": "Foundational networking, algorithms, and security architecture.",
      "theme": "modern_study",
      "conceptCount": 6,
      "createdAt": "2026-08-05T10:00:00.000Z",
      "updatedAt": "2026-08-18T14:30:00.000Z"
    }
  ]
}
```

---

### `GET /api/palaces/:palaceId`
Retrieves single palace details including anchored concepts.

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "palace": {
    "id": "palace_001",
    "name": "Computer Science Nexus",
    "description": "Foundational networking...",
    "theme": "modern_study",
    "conceptCount": 6,
    "concepts": [
      {
        "id": "concept_001",
        "title": "Binary Search",
        "location": "entrance",
        "position": { "x": -3.2, "y": 1.5, "z": 3.0 }
      }
    ]
  }
}
```

---

### `POST /api/palaces`
Creates a new memory palace environment.

#### Request Body:
```json
{
  "name": "Operating Systems & Concurrency",
  "description": "Semaphores, Mutexes, and Deadlocks in a Cyberpunk Laboratory",
  "theme": "cyber_vault",
  "userId": "user_001"
}
```

#### Success Response (`201 Created`):
```json
{
  "success": true,
  "message": "Palace created successfully",
  "palace": {
    "id": "palace_1724200000000",
    "userId": "user_001",
    "name": "Operating Systems & Concurrency",
    "description": "Semaphores, Mutexes, and Deadlocks...",
    "theme": "cyber_vault",
    "conceptCount": 0,
    "createdAt": "2026-08-21T03:30:00.000Z",
    "updatedAt": "2026-08-21T03:30:00.000Z"
  }
}
```

---

### `PUT /api/palaces/:palaceId`
Updates memory palace properties.

#### Request Body:
```json
{
  "name": "Computer Science Nexus (Updated)",
  "description": "Refined networking and cryptography concepts."
}
```

---

### `DELETE /api/palaces/:palaceId`
Deletes a memory palace and cascades to its concepts.

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "message": "Palace deleted successfully"
}
```

---

## 3. Concepts

### `GET /api/palaces/:palaceId/concepts`
Returns all 3D concepts anchored within a palace.

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "count": 6,
  "concepts": [
    {
      "id": "concept_001",
      "palaceId": "palace_001",
      "title": "Binary Search",
      "mnemonic": "The Golden Ratio Slicer",
      "location": "entrance",
      "position": { "x": -3.2, "y": 1.5, "z": 3.0 },
      "description": "A logarithmic search algorithm...",
      "notes": "Requires strictly sorted input.",
      "imageUrl": "https://images.unsplash.com/...",
      "tags": ["Algorithms", "Search"],
      "sm2": {
        "repetitions": 3,
        "easeFactor": 2.5,
        "interval": 6,
        "nextReviewDate": "2026-08-21T09:00:00.000Z"
      }
    }
  ]
}
```

---

### `POST /api/palaces/:palaceId/concepts`
Anchors a new concept to a 3D locus.

#### Request Body:
```json
{
  "title": "Dijkstra's Shortest Path",
  "mnemonic": "The Glowing Priority Queue Compass",
  "location": "desk",
  "position": { "x": -2.8, "y": 1.4, "z": -2.5 },
  "description": "Finds the shortest path between nodes in a graph with non-negative edge weights.",
  "notes": "Uses Min-Heap priority queue for O((V + E) log V) efficiency.",
  "tags": ["Graph", "Greedy", "Algorithms"],
  "userId": "user_001"
}
```

#### Success Response (`201 Created`):
```json
{
  "success": true,
  "message": "Concept created successfully",
  "concept": {
    "id": "concept_1724200000000",
    "palaceId": "palace_001",
    "title": "Dijkstra's Shortest Path",
    "location": "desk",
    "sm2": {
      "repetitions": 0,
      "easeFactor": 2.5,
      "interval": 0,
      "nextReviewDate": "2026-08-21T03:30:00.000Z"
    }
  }
}
```

---

### `PUT /api/concepts/:conceptId`
Updates concept content or spatial coordinates.

---

### `DELETE /api/concepts/:conceptId`
Removes a concept from its locus.

---

## 4. Reviews & Spaced Repetition

### `GET /api/reviews/due`
Returns all concepts whose `sm2.nextReviewDate` $\le$ now.

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "count": 4,
  "dueConcepts": [
    {
      "id": "concept_002",
      "title": "TCP/IP 4-Layer Model",
      "sm2": {
        "repetitions": 2,
        "easeFactor": 2.36,
        "interval": 3,
        "nextReviewDate": "2026-08-20T11:00:00.000Z"
      }
    }
  ]
}
```

---

### `POST /api/reviews`
Submits an active recall rating (0 to 5) for a concept and updates SM-2 scheduling parameters.

#### Request Body:
```json
{
  "conceptId": "concept_002",
  "quality": 5,
  "userId": "user_001"
}
```

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "message": "Review recorded successfully",
  "sm2": {
    "repetitions": 3,
    "easeFactor": 2.46,
    "interval": 7,
    "nextReviewDate": "2026-08-28T11:00:00.000Z",
    "isMastered": false
  },
  "review": {
    "id": "rev_1724200000000",
    "userId": "user_001",
    "conceptId": "concept_002",
    "quality": 5,
    "repetitions": 3,
    "easeFactor": 2.46,
    "interval": 7,
    "reviewedAt": "2026-08-21T03:30:00.000Z"
  }
}
```

---

## 5. Quizzes

### `GET /api/quiz/questions`
Fetches quiz questions (optionally filtered by `conceptId`). Correct answers are sanitized.

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "count": 6,
  "questions": [
    {
      "id": "quiz_001",
      "conceptId": "concept_001",
      "question": "What is the time complexity of Binary Search on a sorted array of size n?",
      "questionType": "multiple-choice",
      "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"]
    }
  ]
}
```

---

### `POST /api/quiz/submit`
Submits an answer to a quiz question, validates it, and triggers an automated SM-2 update.

#### Request Body:
```json
{
  "quizId": "quiz_001",
  "selectedAnswerIndex": 1,
  "userId": "user_001",
  "timeSpentSeconds": 6
}
```

#### Success Response (`200 OK`):
```json
{
  "success": true,
  "quizId": "quiz_001",
  "conceptId": "concept_001",
  "isCorrect": true,
  "score": 100,
  "correctAnswerIndex": 1,
  "explanation": "Binary search eliminates half the remaining elements with each comparison, yielding O(log n) time complexity.",
  "sm2": {
    "repetitions": 4,
    "easeFactor": 2.6,
    "interval": 16,
    "nextReviewDate": "2026-09-06T09:00:00.000Z",
    "isMastered": true
  }
}
```
