const http = require("http");
const assert = require("assert");
const app = require("../backend/server");

console.log("==========================================");
console.log("🧪 Running REST API Integration Tests (Astronomy & Biology Revamp)");
console.log("==========================================");

const PORT = 5099;
const server = http.createServer(app);

server.listen(PORT, async () => {
  const BASE_URL = `http://localhost:${PORT}/api`;

  try {
    // Helper function for making requests
    async function request(path, options = {}) {
      const response = await fetch(`${BASE_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options
      });
      const data = await response.json();
      return { status: response.status, data };
    }

    // Test 1: GET /api base info
    {
      const res = await request("");
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.status, "online");
      console.log("✅ Test 1 Passed: GET /api -> 200 Online status");
    }

    // Test 2: GET /api/palaces
    {
      const res = await request("/palaces");
      assert.strictEqual(res.status, 200);
      assert(Array.isArray(res.data.palaces));
      assert(res.data.palaces.length >= 2);
      console.log(`✅ Test 2 Passed: GET /api/palaces -> ${res.data.palaces.length} palaces retrieved (Astronomy & Biology)`);
    }

    // Test 3: GET /api/palaces/:palaceId
    {
      const res = await request("/palaces/palace_astronomy");
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.palace.id, "palace_astronomy");
      assert(Array.isArray(res.data.palace.concepts));
      assert(res.data.palace.concepts.length >= 5);
      console.log(`✅ Test 3 Passed: GET /api/palaces/palace_astronomy -> Contains ${res.data.palace.concepts.length} Astronomy concepts`);
    }

    // Test 4: GET /api/models
    {
      const res = await request("/models");
      assert.strictEqual(res.status, 200);
      assert(Array.isArray(res.data.models));
      assert(res.data.models.length >= 10);
      console.log(`✅ Test 4 Passed: GET /api/models -> ${res.data.models.length} 3D GLB models indexed`);
    }

    // Test 5: POST /api/palaces (Create new room)
    let createdPalaceId;
    {
      const res = await request("/palaces", {
        method: "POST",
        body: JSON.stringify({
          name: "Quantum Mechanics Vault",
          description: "Superposition, quantum entanglement, and wavefunctions.",
          theme: "cyber_vault"
        })
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.palace.name, "Quantum Mechanics Vault");
      createdPalaceId = res.data.palace.id;
      console.log(`✅ Test 5 Passed: POST /api/palaces -> Created new room "${createdPalaceId}"`);
    }

    // Test 6: POST /api/palaces/:palaceId/concepts (Add 3D model & fact to room)
    {
      const res = await request(`/palaces/${createdPalaceId}/concepts`, {
        method: "POST",
        body: JSON.stringify({
          title: "Schrodinger Wave Equation",
          mnemonic: "The Quantum Probability Cloud on the Central Pedestal",
          location: "entrance",
          modelUrl: "assets/models/astronomy/Sun_1_1391000.glb",
          description: "Linear partial differential equation governing the wave function of a quantum-mechanical system.",
          notes: "i*hbar * d(psi)/dt = H(psi)",
          tags: ["Quantum", "Physics"]
        })
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.concept.title, "Schrodinger Wave Equation");
      console.log(`✅ Test 6 Passed: POST /api/palaces/:id/concepts -> Anchored 3D model to new room`);
    }

    // Test 7: GET /api/reviews/due
    {
      const res = await request("/reviews/due?userId=user_001");
      assert.strictEqual(res.status, 200);
      assert(Array.isArray(res.data.dueConcepts));
      console.log(`✅ Test 7 Passed: GET /api/reviews/due -> ${res.data.dueConcepts.length} due items`);
    }

    // Test 8: POST /api/reviews (Submit review rating)
    {
      const beforeRes = await request("/palaces/palace_astronomy");
      const beforeConcept = beforeRes.data.palace.concepts.find(c => c.id === "concept_astro_001");
      const prevReps = beforeConcept?.sm2?.repetitions || 0;

      const res = await request("/reviews", {
        method: "POST",
        body: JSON.stringify({
          conceptId: "concept_astro_001",
          quality: 5,
          userId: "user_001"
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.success, true);
      assert.strictEqual(res.data.sm2.repetitions, prevReps + 1);
      console.log(`✅ Test 8 Passed: POST /api/reviews -> SM-2 updated to reps=${res.data.sm2.repetitions}, interval=${res.data.sm2.interval}d`);
    }

    // Test 9: POST /api/quiz/submit (Submit quiz answer)
    {
      const res = await request("/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          quizId: "quiz_astro_001",
          selectedAnswerIndex: 1, // Proton-proton chain hydrogen-to-helium fusion
          userId: "user_001"
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.isCorrect, true);
      assert.strictEqual(res.data.score, 100);
      console.log("✅ Test 9 Passed: POST /api/quiz/submit -> Correct answer evaluated with score=100");
    }

    // Cleanup temporary test room
    if (createdPalaceId) {
      await request(`/palaces/${createdPalaceId}`, { method: "DELETE" });
    }

    console.log("==========================================");
    console.log("🎉 All 9 REST API Integration Tests Passed!");
    console.log("==========================================\n");
  } catch (err) {
    console.error("❌ API Test Failure:", err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
