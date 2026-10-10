const { calculateSM2 } = require("../backend/services/sm2");
const assert = require("assert");

console.log("==========================================");
console.log("🧪 Running SM-2 Algorithm Unit Tests");
console.log("==========================================");

// Test 1: First successful review (q=5)
{
  const result = calculateSM2({ quality: 5, repetitions: 0, easeFactor: 2.5, interval: 0 });
  assert.strictEqual(result.repetitions, 1, "Repetitions should increment to 1 on first success");
  assert.strictEqual(result.interval, 1, "First interval should be 1 day");
  assert.strictEqual(result.easeFactor, 2.6, "EF should increase from 2.5 to 2.6 on q=5");
  console.log("✅ Test 1 Passed: First review q=5 -> reps=1, interval=1, EF=2.6");
}

// Test 2: Second successful review (q=5)
{
  const result = calculateSM2({ quality: 5, repetitions: 1, easeFactor: 2.6, interval: 1 });
  assert.strictEqual(result.repetitions, 2, "Repetitions should increment to 2");
  assert.strictEqual(result.interval, 6, "Second interval should be 6 days");
  assert.strictEqual(result.easeFactor, 2.7, "EF should increase to 2.7");
  console.log("✅ Test 2 Passed: Second review q=5 -> reps=2, interval=6, EF=2.7");
}

// Test 3: Third review with moderate recall (q=4)
{
  const result = calculateSM2({ quality: 4, repetitions: 2, easeFactor: 2.7, interval: 6 });
  assert.strictEqual(result.repetitions, 3, "Repetitions should increment to 3");
  assert.strictEqual(result.interval, 16, "Third interval should be round(6 * 2.7) = 16 days");
  assert.strictEqual(result.easeFactor, 2.7, "EF remains 2.7 for q=4");
  console.log("✅ Test 3 Passed: Third review q=4 -> reps=3, interval=16, EF=2.7");
}

// Test 4: Failed recall lapse (q=1) resets repetitions and interval
{
  const result = calculateSM2({ quality: 1, repetitions: 3, easeFactor: 2.7, interval: 16 });
  assert.strictEqual(result.repetitions, 0, "Repetitions must reset to 0 on failure");
  assert.strictEqual(result.interval, 1, "Interval must reset to 1 day on failure");
  assert(result.easeFactor < 2.7, "EF must decrease on failed recall");
  console.log(`✅ Test 4 Passed: Failed review q=1 -> reps=0, interval=1, EF decreased to ${result.easeFactor}`);
}

// Test 5: Ease factor minimum clamp (EF >= 1.3)
{
  let state = { quality: 0, repetitions: 0, easeFactor: 1.35, interval: 0 };
  const result = calculateSM2(state);
  assert.strictEqual(result.easeFactor, 1.3, "EF must not drop below 1.3 bound");
  console.log("✅ Test 5 Passed: EF lower bound clamped at 1.3");
}

// Test 6: Mastery threshold detection
{
  const result = calculateSM2({ quality: 5, repetitions: 3, easeFactor: 2.5, interval: 15 });
  assert.strictEqual(result.isMastered, true, "Concept with 4 consecutive reps and EF >= 2.0 is marked mastered");
  console.log("✅ Test 6 Passed: Concept correctly identified as mastered at reps=4");
}

console.log("==========================================");
console.log("🎉 All SM-2 Unit Tests Passed Successfully!");
console.log("==========================================\n");
