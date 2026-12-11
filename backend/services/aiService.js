/**
 * MemoraXR Adaptive AI & Study Intelligence Service
 *
 * Priority Order:
 *  1. Google Gemini (GEMINI_API_KEY)
 *  2. Groq Cloud (GROQ_API_KEY)
 *  3. Local Ollama (OLLAMA_URL or auto-detected http://127.0.0.1:11434)
 *  4. Strict Offline Analyzer (when no LLM is active — clearly disclosed)
 */

const STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "into", "about", "which",
  "where", "when", "what", "while", "there", "their", "they", "them", "these",
  "those", "have", "has", "had", "been", "being", "were", "was", "are", "is",
  "can", "could", "will", "would", "should", "such", "than", "then", "also",
  "only", "more", "most", "some", "many", "each", "other", "over", "under",
  "between", "through", "during", "before", "after", "above", "below", "because",
  "using", "used", "make", "made", "very", "much", "like", "just", "even", "both"
]);

let cachedOllamaInfo = { checkedAt: 0, available: false, url: null, models: [], selectedModel: null };

function stripMarkdown(md) {
  return String(md || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/[*_~>#-]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSentences(md) {
  const clean = String(md || "")
    .replace(/^#+\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/\n+/g, ". ");
  return clean
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length >= 20 && s.length <= 320);
}

function extractKeywords(text, limit = 12) {
  const words = stripMarkdown(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(w => w.length >= 4 && !STOPWORDS.has(w));
  const counts = new Map();
  words.forEach(w => counts.set(w, (counts.get(w) || 0) + 1));
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

function extractKeyValueBullets(md) {
  const pairs = [];
  const lines = String(md || "").split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\s*(?:[-*•]|\d+\.)?\s*\*\*([^*:]{2,60}):?\*\*:?\s*(.{10,})$/);
    if (m) {
      pairs.push({ term: m[1].trim(), detail: m[2].trim() });
      continue;
    }
    const colon = line.match(/^\s*(?:[-*•])?\s*([A-Za-z0-9\s/-]{3,45}):\s+(.{12,})$/);
    if (colon && !colon[1].toLowerCase().startsWith("http")) {
      pairs.push({ term: colon[1].trim(), detail: colon[2].trim() });
    }
  }
  return pairs;
}

function parseJsonFromLLM(raw) {
  const cleaned = String(raw || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const startObj = cleaned.indexOf("{");
  const startArr = cleaned.indexOf("[");
  let start = -1;
  if (startObj !== -1 && startArr !== -1) start = Math.min(startObj, startArr);
  else start = Math.max(startObj, startArr);
  if (start === -1) throw new Error("No JSON payload in model output");
  return JSON.parse(cleaned.slice(start));
}

function pickPreferredOllamaModel(models) {
  const names = models.map(m => m.name || m.model).filter(Boolean);
  if (!names.length) return null;
  if (process.env.OLLAMA_MODEL && names.some(n => n.startsWith(process.env.OLLAMA_MODEL))) {
    return names.find(n => n.startsWith(process.env.OLLAMA_MODEL));
  }
  const preferredOrder = ["qwen2.5", "llama3.1", "llama3.2", "llama3", "mistral", "gemma2", "deepseek", "phi3"];
  for (const pref of preferredOrder) {
    const match = names.find(n => n.toLowerCase().includes(pref) && !n.toLowerCase().includes("embed"));
    if (match) return match;
  }
  return names.find(n => !n.toLowerCase().includes("embed")) || names[0];
}

async function detectLocalOllama(force = false) {
  const now = Date.now();
  if (!force && now - cachedOllamaInfo.checkedAt < 15000) {
    return cachedOllamaInfo;
  }
  const candidateUrl = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 900);
    const res = await fetch(`${candidateUrl}/api/tags`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const models = Array.isArray(data.models) ? data.models : [];
    const selectedModel = pickPreferredOllamaModel(models);
    cachedOllamaInfo = {
      checkedAt: now,
      available: Boolean(selectedModel),
      serverReachable: true,
      url: candidateUrl,
      models: models.map(m => ({ name: m.name, size: m.size })),
      selectedModel
    };
  } catch (_) {
    cachedOllamaInfo = {
      checkedAt: now,
      available: false,
      serverReachable: false,
      url: candidateUrl,
      models: [],
      selectedModel: null
    };
  }
  return cachedOllamaInfo;
}

async function callLLM(systemPrompt, userPrompt, options = {}) {
  const temperature = options.temperature ?? 0.25;
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { temperature }
      })
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Empty Gemini response");
    return { provider: `gemini:${model}`, text };
  }

  if (groqKey) {
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${groqKey}`
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty Groq response");
    return { provider: `groq:${model}`, text };
  }

  // Local Ollama (explicit OLLAMA_URL or auto-detected on 127.0.0.1:11434)
  const ollama = await detectLocalOllama();
  if (ollama.available && ollama.selectedModel) {
    const endpoint = `${ollama.url}/api/chat`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: ollama.selectedModel,
        stream: false,
        options: { temperature },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    const text = data.message?.content;
    if (!text) throw new Error("Empty Ollama response");
    return { provider: `ollama:${ollama.selectedModel}`, text };
  }

  return null;
}

async function getActiveProviderNameAsync() {
  if (process.env.GEMINI_API_KEY) return `gemini:${process.env.GEMINI_MODEL || "gemini-2.0-flash"}`;
  if (process.env.GROQ_API_KEY) return `groq:${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}`;
  const ollama = await detectLocalOllama();
  if (ollama.available && ollama.selectedModel) return `ollama:${ollama.selectedModel}`;
  return "local-heuristic";
}

function getActiveProviderName() {
  if (process.env.GEMINI_API_KEY) return `gemini:${process.env.GEMINI_MODEL || "gemini-2.0-flash"}`;
  if (process.env.GROQ_API_KEY) return `groq:${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}`;
  if (cachedOllamaInfo.available && cachedOllamaInfo.selectedModel) return `ollama:${cachedOllamaInfo.selectedModel}`;
  if (process.env.OLLAMA_URL) return `ollama:${process.env.OLLAMA_MODEL || "llama3.2"}`;
  return "local-heuristic";
}

// ── 1. Auto-Generate Flashcards ──────────────────────────────────────────────
async function generateFlashcardsFromText(title, markdownText, count = 6) {
  const safeCount = Math.max(1, Math.min(15, Number(count) || 6));
  try {
    const llm = await callLLM(
      "You are an expert cognitive science tutor. Output ONLY valid JSON.",
      `Generate ${safeCount} concise active-recall flashcards for "${title}" from the notes below.
Return a JSON array of objects: [{"front":"question","back":"clear concise answer","hint":"short memory cue","tags":["tag"]}].

Notes:
${String(markdownText || "").slice(0, 8000)}`
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      const list = Array.isArray(parsed) ? parsed : (parsed.flashcards || []);
      if (list.length > 0) {
        return {
          provider: llm.provider,
          flashcards: list.slice(0, safeCount).map(c => ({
            front: String(c.front || "").trim(),
            back: String(c.back || "").trim(),
            hint: String(c.hint || "").trim(),
            tags: Array.isArray(c.tags) ? c.tags : [title]
          })).filter(c => c.front && c.back)
        };
      }
    }
  } catch (err) {
    console.warn("[AI] Flashcard LLM fallback:", err.message);
  }

  const pairs = extractKeyValueBullets(markdownText);
  const sentences = extractSentences(markdownText);
  const cards = [];

  for (const p of pairs) {
    if (cards.length >= safeCount) break;
    cards.push({
      front: `In ${title}, what is the role or definition of "${p.term}"?`,
      back: p.detail,
      hint: `Key concept: ${p.term}`,
      tags: [title]
    });
  }

  const keywords = extractKeywords(markdownText, 10);
  for (const s of sentences) {
    if (cards.length >= safeCount) break;
    const kw = keywords.find(k => new RegExp(`\\b${k}\\b`, "i").test(s));
    if (kw && !cards.some(c => c.back === s)) {
      const cloze = s.replace(new RegExp(`\\b(${kw})\\b`, "i"), "________");
      cards.push({
        front: `Fill in the missing term (${title}): ${cloze}`,
        back: `${kw} — ${s}`,
        hint: `Starts with "${kw.slice(0, 2).toUpperCase()}..." (${kw.length} letters)`,
        tags: [title, kw]
      });
    }
  }

  if (cards.length === 0 && stripMarkdown(markdownText)) {
    cards.push({
      front: `Summarize the core principle of "${title}" in one or two sentences.`,
      back: stripMarkdown(markdownText).slice(0, 240),
      hint: keywords.slice(0, 3).join(", ") || title,
      tags: [title]
    });
  }

  return { provider: "local-heuristic", flashcards: cards.slice(0, safeCount) };
}

// ── 2. Auto-Generate Practice Test Questions ─────────────────────────────────
async function generateTestFromText(title, markdownText, count = 5) {
  const safeCount = Math.max(1, Math.min(12, Number(count) || 5));
  try {
    const llm = await callLLM(
      "You are an exam designer. Output ONLY valid JSON.",
      `Create ${safeCount} diagnostic multiple-choice questions testing deep conceptual understanding and common misconceptions of "${title}".
Return a JSON array: [{"question":"...","options":["A","B","C","D"],"correctAnswerIndex":0,"explanation":"..."}].

Notes:
${String(markdownText || "").slice(0, 8000)}`
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      const list = Array.isArray(parsed) ? parsed : (parsed.questions || []);
      if (list.length > 0) {
        return {
          provider: llm.provider,
          questions: list.slice(0, safeCount).map(q => ({
            question: String(q.question || "").trim(),
            options: Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 4).map(String) : ["True", "False"],
            correctAnswerIndex: Number(q.correctAnswerIndex) || 0,
            explanation: String(q.explanation || "").trim()
          })).filter(q => q.question)
        };
      }
    }
  } catch (err) {
    console.warn("[AI] Quiz LLM fallback:", err.message);
  }

  const pairs = extractKeyValueBullets(markdownText);
  const sentences = extractSentences(markdownText);
  const keywords = extractKeywords(markdownText, 16);
  const questions = [];

  for (let i = 0; i < pairs.length && questions.length < safeCount; i++) {
    const target = pairs[i];
    const distractors = pairs.filter((_, idx) => idx !== i).map(p => p.detail).slice(0, 3);
    if (distractors.length >= 1) {
      const correctIdx = i % (distractors.length + 1);
      const options = [...distractors];
      options.splice(correctIdx, 0, target.detail);
      questions.push({
        question: `Which statement accurately describes "${target.term}" in ${title}?`,
        options: options.slice(0, 4),
        correctAnswerIndex: correctIdx,
        explanation: `${target.term}: ${target.detail}`
      });
    } else {
      questions.push({
        question: `True or False: In ${title}, "${target.term}" refers to: ${target.detail}`,
        options: ["True", "False"],
        correctAnswerIndex: 0,
        explanation: `${target.term}: ${target.detail}`
      });
    }
  }

  for (let i = 0; i < sentences.length && questions.length < safeCount; i++) {
    const s = sentences[i];
    const answerKw = keywords.find(k => new RegExp(`\\b${k}\\b`, "i").test(s));
    if (!answerKw) continue;
    const otherKws = keywords.filter(k => k !== answerKw && !s.toLowerCase().includes(k)).slice(0, 3);
    if (otherKws.length >= 1) {
      const correctIdx = (i + 1) % (otherKws.length + 1);
      const options = [...otherKws];
      options.splice(correctIdx, 0, answerKw);
      const masked = s.replace(new RegExp(`\\b(${answerKw})\\b`, "i"), "______");
      questions.push({
        question: `Complete the statement accurately: "${masked}"`,
        options: options.slice(0, 4),
        correctAnswerIndex: correctIdx,
        explanation: s
      });
    } else {
      questions.push({
        question: `True or False: ${s}`,
        options: ["True", "False"],
        correctAnswerIndex: 0,
        explanation: s
      });
    }
  }

  return { provider: "local-heuristic", questions: questions.slice(0, safeCount) };
}

// ── 3. Strict Adversarial Feynman Fault Analyzer ─────────────────────────────
async function evaluateFeynmanExplanation(topicTitle, referenceMarkdown, userExplanation) {
  const userText = String(userExplanation || "").trim();
  if (userText.length < 15) {
    return {
      provider: getActiveProviderName(),
      passed: false,
      accuracyScore: 0,
      clarityScore: 10,
      completenessScore: 5,
      overallScore: 5,
      strengths: [],
      factualErrors: [{
        studentClaim: userText || "(empty)",
        whyWrong: "Too brief to demonstrate understanding of the mechanism.",
        correction: `Explain the core cause-and-effect behind ${topicTitle} in 3–5 clear sentences.`,
        severity: "critical"
      }],
      causalGaps: ["No causal explanation provided."],
      missingConcepts: ["Explain the core mechanism step-by-step in your own everyday words."],
      jargonFlags: [],
      misconceptions: ["Explanation is too brief to verify understanding."],
      socraticFollowUps: [`In your own words, what is the main job or cause behind ${topicTitle}?`],
      simplifiedFeedback: "Write or speak at least 3 sentences explaining the 'why' and 'how' as if teaching a beginner.",
      suggestedNextStep: "Explain the cause-and-effect chain without peeking at your notes."
    };
  }

  try {
    const llm = await callLLM(
      `You are a strict academic examiner and Richard Feynman grading a student's plain-language explanation.
DO NOT rubber-stamp or give high scores just because keywords appear!
Your job is to catch EVERY factual mistake, reversed cause-and-effect, wrong number/formula, unsubstantiated buzzword, and conceptual gap.
Output ONLY valid JSON.`,
      `Topic: "${topicTitle}"

Reference Material (Ground Truth):
${String(referenceMarkdown || "(No reference notes provided — evaluate against standard university-level domain facts for this topic.)").slice(0, 6500)}

Student's Explanation:
"""
${userText.slice(0, 3500)}
"""

Grade strictly claim by claim:
1. Identify any factual errors, wrong mechanisms, wrong numbers, or contradictions vs the ground truth.
2. Flag causal gaps where the student stated WHAT happens without explaining WHY/HOW.
3. Flag circular jargon (technical terms used without unpacking what they mean simply).
4. List critical missing concepts from the reference material.
5. Set "passed": true ONLY if accuracyScore >= 70 AND completenessScore >= 65 AND factualErrors is empty.

Return ONLY valid JSON:
{
  "passed": false,
  "accuracyScore": 0-100,
  "clarityScore": 0-100,
  "completenessScore": 0-100,
  "overallScore": 0-100,
  "strengths": ["specific accurate claim the student explained well"],
  "factualErrors": [
    {
      "studentClaim": "exact claim the student wrote that is wrong/flawed",
      "whyWrong": "why that claim is scientifically/factually wrong",
      "correction": "the accurate mechanism/fact",
      "severity": "critical|major|minor"
    }
  ],
  "causalGaps": ["step where student skipped explaining why/how"],
  "jargonFlags": ["ONLY list technical terms that actually appear in the Student's Explanation without explanation; use [] if none"],
  "missingConcepts": ["important concept from reference material omitted by student"],
  "socraticFollowUps": ["1-2 pointed questions targeting the student's exact flaw or gap"],
  "simplifiedFeedback": "2-4 direct, constructive sentences addressing their exact errors first, then guiding them",
  "suggestedNextStep": "concrete next action"
}`,
      { temperature: 0.15 }
    );

    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      const factualErrors = Array.isArray(parsed.factualErrors) ? parsed.factualErrors : [];
      const accuracyScore = Math.max(0, Math.min(100, Number(parsed.accuracyScore ?? 60)));
      const clarityScore = Math.max(0, Math.min(100, Number(parsed.clarityScore ?? 60)));
      const completenessScore = Math.max(0, Math.min(100, Number(parsed.completenessScore ?? 60)));
      const computedOverall = Math.round((accuracyScore * 0.45) + (completenessScore * 0.35) + (clarityScore * 0.20));
      const overallScore = Number.isFinite(Number(parsed.overallScore))
        ? Math.min(Number(parsed.overallScore), factualErrors.length > 0 ? 64 : 100)
        : computedOverall;
      const passed = Boolean(parsed.passed) && accuracyScore >= 70 && completenessScore >= 65 && factualErrors.length === 0;

      const misconceptions = [
        ...factualErrors.map(e => `${e.studentClaim ? `"${e.studentClaim}" -> ` : ""}${e.whyWrong || e.correction}`),
        ...(Array.isArray(parsed.misconceptions) ? parsed.misconceptions : [])
      ];

      return {
        provider: llm.provider,
        passed,
        accuracyScore,
        clarityScore,
        completenessScore,
        overallScore,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        factualErrors,
        causalGaps: Array.isArray(parsed.causalGaps) ? parsed.causalGaps : [],
        jargonFlags: Array.isArray(parsed.jargonFlags) ? parsed.jargonFlags : [],
        missingConcepts: Array.isArray(parsed.missingConcepts) ? parsed.missingConcepts : [],
        misconceptions,
        socraticFollowUps: Array.isArray(parsed.socraticFollowUps) ? parsed.socraticFollowUps : [],
        simplifiedFeedback: String(parsed.simplifiedFeedback || ""),
        suggestedNextStep: String(parsed.suggestedNextStep || "")
      };
    }
  } catch (err) {
    console.warn("[AI] Feynman LLM fallback:", err.message);
  }

  // Strict Non-LLM Offline Fallback: NEVER award high score for keyword stuffing; check contradictions & number mismatches
  const refText = stripMarkdown(referenceMarkdown);
  const refKeywords = extractKeywords(referenceMarkdown, 12);
  const refPairs = extractKeyValueBullets(referenceMarkdown);
  const lowerUser = userText.toLowerCase();
  const wordCount = userText.split(/\s+/).filter(Boolean).length;

  const factualErrors = [];

  // 1) Detect explicit negation & antonym polarity mismatches against key reference sentences
  const refSentences = extractSentences(referenceMarkdown);
  const userClauses = userText.split(/[.!?;]+|\band\b/i).map(s => s.trim()).filter(Boolean);
  const antonymPairs = [
    ["increase", "decrease"],
    ["increases", "decreases"],
    ["higher", "lower"],
    ["faster", "slower"],
    ["more", "less"],
    ["always", "never"],
    ["core", "surface"],
    ["attract", "repel"],
    ["conserved", "destroyed"]
  ];

  for (const clause of userClauses) {
    const clauseLower = clause.toLowerCase();
    const userNegates = /\b(not|never|no|doesn't|don't|cannot|can't|without|impossible)\b/.test(clauseLower);
    for (const refS of refSentences) {
      const refLower = refS.toLowerCase();
      const refNegates = /\b(not|never|no|doesn't|don't|cannot|can't|without|impossible)\b/.test(refLower);
      const sharedTerms = refKeywords.filter(k => clauseLower.includes(k) && refLower.includes(k));
      const antonymFlip = antonymPairs.some(([a, b]) =>
        (clauseLower.includes(a) && refLower.includes(b)) || (clauseLower.includes(b) && refLower.includes(a))
      );
      if (sharedTerms.length >= 2 && (userNegates !== refNegates || antonymFlip)) {
        factualErrors.push({
          studentClaim: clause,
          whyWrong: `Claim contradicts reference statement involving: ${sharedTerms.join(", ")}.`,
          correction: refS,
          severity: "major"
        });
        break;
      }
    }
  }

  // 2) Detect numeric mismatches if user states a conflicting number next to a reference unit/term
  const refNums = [...refText.matchAll(/(\b\d+(?:\.\d+)?)\s*(%|km|m\/s|k|million|billion|days|hours|bonds?)\b/gi)]
    .map(m => ({ num: m[1], unit: m[2].toLowerCase() }));
  const userNums = [...userText.matchAll(/(\b\d+(?:\.\d+)?)\s*(%|km|m\/s|k|million|billion|days|hours|bonds?)\b/gi)]
    .map(m => ({ num: m[1], unit: m[2].toLowerCase(), raw: m[0] }));
  for (const un of userNums) {
    const matchingUnitRefs = refNums.filter(rn => rn.unit === un.unit);
    if (matchingUnitRefs.length > 0 && !matchingUnitRefs.some(rn => rn.num === un.num)) {
      factualErrors.push({
        studentClaim: un.raw,
        whyWrong: `Value "${un.raw}" does not match the reference figure (${matchingUnitRefs.map(r => `${r.num} ${r.unit}`).join(" / ")}).`,
        correction: `Check the exact quantitative value in your notes (${matchingUnitRefs.map(r => `${r.num} ${r.unit}`).join(" / ")}).`,
        severity: "major"
      });
    }
  }

  const covered = refKeywords.filter(k => lowerUser.includes(k));
  const missing = refKeywords.filter(k => !lowerUser.includes(k)).slice(0, 5);
  const hasReasoning = /\b(because|therefore|so that|causes|leads to|means|results in|due to|works by)\b/i.test(userText);

  const jargonFlags = refPairs
    .filter(p => lowerUser.includes(p.term.toLowerCase()) && wordCount < 45)
    .map(p => `You used "${p.term}" without unpacking how it works in plain language.`);

  const coverageRatio = refKeywords.length > 0 ? covered.length / refKeywords.length : 0.35;
  const completenessScore = Math.min(75, Math.round(coverageRatio * 70 + (wordCount >= 40 ? 10 : 0)));
  const accuracyScore = Math.max(15, 70 - (factualErrors.length * 25));
  const clarityScore = Math.min(75, Math.round((hasReasoning ? 50 : 25) + (jargonFlags.length === 0 ? 15 : 0)));
  const overallScore = Math.min(68, Math.round((accuracyScore * 0.45) + (completenessScore * 0.35) + (clarityScore * 0.20)));

  const causalGaps = hasReasoning ? [] : ["Missing explicit cause-and-effect links ('because', 'leads to', 'results in')."];
  const missingDetails = missing.map(k => {
    const matchingSentence = refSentences.find(s => s.toLowerCase().includes(k));
    return matchingSentence ? `Missing "${k}": ${matchingSentence}` : `Did not explain "${k}".`;
  });

  const socraticFollowUps = [];
  if (factualErrors.length > 0) {
    socraticFollowUps.push(`Re-check your claim "${factualErrors[0].studentClaim}" — why does the reference state the opposite?`);
  }
  if (missing.length > 0) {
    socraticFollowUps.push(`How does "${missing[0]}" fit into the mechanism of ${topicTitle}?`);
  }

  return {
    provider: "local-heuristic",
    passed: false,
    aiRequiredNotice: "Local/Cloud LLM is not running — start Ollama (ollama serve) or add a free Gemini/Groq key in AI Settings for full semantic fault detection.",
    accuracyScore,
    clarityScore,
    completenessScore,
    overallScore,
    strengths: covered.length > 0 ? [`Referenced key concepts: ${covered.slice(0, 4).join(", ")}.`] : [],
    factualErrors,
    causalGaps,
    jargonFlags,
    missingConcepts: missingDetails,
    misconceptions: factualErrors.map(e => `${e.studentClaim} -> ${e.whyWrong}`),
    socraticFollowUps,
    simplifiedFeedback: factualErrors.length > 0
      ? `Found ${factualErrors.length} potential contradiction(s) against your notes. Note: full semantic fault grading requires Ollama or Gemini/Groq connected in AI Settings.`
      : `Covered ${covered.length}/${Math.max(1, refKeywords.length)} terms offline. Start Ollama or connect Gemini/Groq in AI Settings so the AI can deeply verify your reasoning for hidden misconceptions.`,
    suggestedNextStep: "Connect Ollama / Gemini / Groq in AI Settings, or review the flagged gaps and refine your explanation."
  };
}

// ── 4. Bundle-Grounded AI Study Tutor (RAG + Socratic Modes) ─────────────────
async function askStudyTutor({ bundleName, goal, nodes = [], userQuestion, mode = "explain", history = [] }) {
  const queryKws = extractKeywords(userQuestion, 8);
  const scoredNodes = nodes
    .map(n => {
      const hay = `${n.title} ${n.summary || ""} ${n.contentMarkdown || ""}`.toLowerCase();
      let score = 0;
      queryKws.forEach(k => { if (hay.includes(k)) score += (n.title.toLowerCase().includes(k) ? 3 : 1); });
      if (n.nodeType === "topic") score += 0.5;
      return { node: n, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const contextBlocks = scoredNodes.map(({ node }) =>
    `[Topic: ${node.title} | Mastery: ${node.masteryScore || 0}%${(node.misconceptions || []).length ? ` | Past Faults: ${node.misconceptions.join("; ")}` : ""}]\n${String(node.contentMarkdown || node.summary || "").slice(0, 1500)}`
  ).join("\n\n---\n\n");

  const modeInstructions = {
    explain: "Explain clearly at the student's level using concrete analogies, grounded in their bundle notes, and cite [Topic: ...] when referencing a note.",
    quiz_me: "Do NOT just give the answer away. Ask 1 sharp diagnostic question based on the bundle notes to test the student, and give a tiny hint.",
    debug_thinking: "Act as a fault-finder: inspect the student's reasoning/question for hidden assumptions or misconceptions, pinpoint exactly where it breaks, and correct it."
  };

  const recentHist = (Array.isArray(history) ? history.slice(-6) : [])
    .map(m => `${m.role === "user" ? "Student" : "Tutor"}: ${m.content}`)
    .join("\n");

  try {
    const llm = await callLLM(
      `You are MemoraXR AI Study Tutor for "${bundleName}" (Student Goal: ${goal || "Deep mastery"}).
Mode: ${modeInstructions[mode] || modeInstructions.explain}
Ground every answer in the provided Bundle Notes whenever relevant, and explicitly point out any student errors.`,
      `Relevant Bundle Notes:\n${contextBlocks || "(No notes in bundle yet)"}\n\n${recentHist ? `Recent Conversation:\n${recentHist}\n\n` : ""}Student Message:\n${userQuestion}`
    );
    if (llm) {
      return {
        provider: llm.provider,
        reply: llm.text.trim(),
        citedTopics: scoredNodes.map(s => ({ id: s.node.id, title: s.node.title }))
      };
    }
  } catch (err) {
    console.warn("[AI] Tutor fallback:", err.message);
  }

  const top = scoredNodes[0]?.node;
  return {
    provider: "local-heuristic",
    reply: top
      ? `[Offline Mode — Connect Ollama or a free Gemini/Groq key in AI Settings for conversational tutoring]\n\nMost relevant note in "${bundleName}" is "${top.title}":\n${stripMarkdown(top.contentMarkdown || top.summary).slice(0, 450)}`
      : `[Offline Mode] Add notes to "${bundleName}" and start Ollama or add a free Gemini/Groq key in AI Settings to chat with the AI Study Tutor.`,
    citedTopics: top ? [{ id: top.id, title: top.title }] : []
  };
}

// ── 5. AI Open-Ended Short-Answer Grader ─────────────────────────────────────
async function gradeShortAnswer(topicTitle, referenceMarkdown, question, studentAnswer) {
  const ans = String(studentAnswer || "").trim();
  if (!ans) {
    return { provider: getActiveProviderName(), passed: false, score: 0, feedback: "Write an answer first.", fault: "No answer submitted." };
  }

  try {
    const llm = await callLLM(
      "You are a strict university grader. Grade short-answer responses accurately against the reference notes. Output ONLY valid JSON.",
      `Topic: "${topicTitle}"
Question: "${question}"
Reference Notes:
${String(referenceMarkdown || "").slice(0, 5000)}

Student Answer:
"${ans}"

Return JSON:
{
  "passed": true/false (true only if score >= 70),
  "score": 0-100,
  "fault": "specific error or missing key point (empty string if none)",
  "feedback": "2-3 sentence targeted correction or confirmation",
  "idealAnswer": "concise model answer"
}`,
      { temperature: 0.15 }
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      const score = Math.max(0, Math.min(100, Number(parsed.score) || 0));
      return {
        provider: llm.provider,
        passed: Boolean(parsed.passed) && score >= 70,
        score,
        fault: String(parsed.fault || ""),
        feedback: String(parsed.feedback || ""),
        idealAnswer: String(parsed.idealAnswer || "")
      };
    }
  } catch (err) {
    console.warn("[AI] Short answer grader fallback:", err.message);
  }

  const kws = extractKeywords(referenceMarkdown, 8);
  const lower = ans.toLowerCase();
  const hits = kws.filter(k => lower.includes(k));
  const score = Math.min(70, Math.round((hits.length / Math.max(1, kws.length)) * 70));
  return {
    provider: "local-heuristic",
    passed: false,
    score,
    fault: "Connect Ollama or Gemini/Groq in AI Settings for true short-answer semantic grading.",
    feedback: `Matched ${hits.length}/${Math.max(1, kws.length)} reference terms offline.`,
    idealAnswer: stripMarkdown(referenceMarkdown).slice(0, 260)
  };
}

// ── 6. Teach at the Right Level + Elaboration Prompts ────────────────────────
async function explainAtLevel(topicTitle, referenceMarkdown, level = "standard", goal = "") {
  const safeLevel = ["beginner", "standard", "technical"].includes(level) ? level : "standard";
  try {
    const llm = await callLLM(
      "You are an adaptive tutor adjusting explanation depth to the learner's level. Output ONLY valid JSON.",
      `Topic: "${topicTitle}"
Target Level: ${safeLevel} (beginner = everyday intuition & analogies; standard = clear exam-ready structure; technical = rigorous mechanisms & formulas)
Student Goal: ${goal || "Deep understanding and long-term recall"}

Source Notes:
${String(referenceMarkdown || "").slice(0, 6000)}

Return JSON:
{
  "explanation": "clear tailored explanation",
  "analogies": ["1-2 concrete mental models or analogies"],
  "keyTakeaways": ["3-4 concise bullet takeaways"],
  "elaborationPrompts": ["2 'Why/How/What if' elaboration questions for the student to think through"]
}`
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      return {
        provider: llm.provider,
        level: safeLevel,
        explanation: String(parsed.explanation || ""),
        analogies: Array.isArray(parsed.analogies) ? parsed.analogies : [],
        keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
        elaborationPrompts: Array.isArray(parsed.elaborationPrompts) ? parsed.elaborationPrompts : []
      };
    }
  } catch (err) {
    console.warn("[AI] Explain LLM fallback:", err.message);
  }

  const sentences = extractSentences(referenceMarkdown);
  const pairs = extractKeyValueBullets(referenceMarkdown);
  const keywords = extractKeywords(referenceMarkdown, 6);

  let explanation = stripMarkdown(referenceMarkdown).slice(0, 600);
  if (safeLevel === "beginner") {
    explanation = `Core intuition for ${topicTitle}: ${sentences.slice(0, 2).join(" ") || explanation} Focus first on the big picture (${keywords.slice(0, 3).join(", ")}) before memorizing details.`;
  } else if (safeLevel === "technical") {
    explanation = `Technical breakdown of ${topicTitle}: ${sentences.join(" ") || explanation}`;
  }

  return {
    provider: "local-heuristic",
    level: safeLevel,
    explanation,
    analogies: pairs.length > 0
      ? [`Connect "${pairs[0].term}" to a physical cause-and-effect chain: ${pairs[0].detail}`]
      : [`Picture ${topicTitle} as an input -> mechanism -> output system involving ${keywords.slice(0, 2).join(" and ") || "its core parts"}.`],
    keyTakeaways: pairs.length > 0 ? pairs.slice(0, 4).map(p => `${p.term}: ${p.detail}`) : sentences.slice(0, 4),
    elaborationPrompts: [
      `Why does ${topicTitle} work this way, and what would fail if ${keywords[0] || "its primary mechanism"} were removed?`,
      `How does ${topicTitle} connect to or contrast with another topic in your bundle?`
    ]
  };
}

// ── 7. Extract Knowledge Graph Nodes & Edges ─────────────────────────────────
async function extractConceptsAndEdges(title, markdownText) {
  try {
    const llm = await callLLM(
      "You extract structured concept maps from study material. Output ONLY valid JSON.",
      `Extract 3-6 key sub-topics and causal/prerequisite relationships from "${title}".
Return JSON:
{
  "topics": [{"title":"...","summary":"...","contentMarkdown":"..."}],
  "edges": [{"sourceTitle":"...","targetTitle":"...","relation":"prerequisite|causes|part_of|contrasts","label":"short verb phrase"}]
}

Text:
${String(markdownText || "").slice(0, 8000)}`
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      if (Array.isArray(parsed.topics) && parsed.topics.length > 0) {
        return {
          provider: llm.provider,
          topics: parsed.topics,
          edges: Array.isArray(parsed.edges) ? parsed.edges : []
        };
      }
    }
  } catch (err) {
    console.warn("[AI] Graph extraction LLM fallback:", err.message);
  }

  const sections = [];
  const lines = String(markdownText || "").split(/\r?\n/);
  let current = { title: title || "Core Concepts", lines: [] };
  for (const line of lines) {
    const h = line.match(/^#{1,3}\s+(.+)$/);
    if (h) {
      if (current.lines.join("\n").trim()) sections.push(current);
      current = { title: h[1].trim(), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.join("\n").trim() || sections.length === 0) sections.push(current);

  const topics = sections.slice(0, 8).map(sec => {
    const body = sec.lines.join("\n").trim() || stripMarkdown(markdownText).slice(0, 400);
    return {
      title: sec.title,
      summary: stripMarkdown(body).slice(0, 140),
      contentMarkdown: `# ${sec.title}\n\n${body}`
    };
  });

  const edges = [];
  for (let i = 0; i < topics.length - 1; i++) {
    edges.push({
      sourceTitle: topics[i].title,
      targetTitle: topics[i + 1].title,
      relation: "prerequisite",
      label: "builds toward"
    });
  }

  return { provider: "local-heuristic", topics, edges };
}

async function generate3DAssemblySpec(prompt) {
  const llm = await callLLM(
    "You design clean 3D geometric assemblies for educational models. Output ONLY a valid JSON array.",
    `Design a 3D multi-part object representing "${prompt}" using 3 to 8 primitive shapes.
Allowed shapes: "box", "sphere", "torus", "octahedron", "cylinder", "cone".
Coordinates are in meters (center X=0, ground Y=0, up is +Y, Z=0). Colors are RGB floats [0..1, 0..1, 0..1].
Return ONLY JSON array:
[{"shape":"sphere","size":[0.4],"translation":[0,0.8,0],"color":[0.9,0.5,0.2]}]`
  );
  if (!llm) return null;
  const parsed = parseJsonFromLLM(llm.text);
  return Array.isArray(parsed) ? parsed : (parsed.parts || null);
}

async function testConnection() {
  const active = await getActiveProviderNameAsync();
  if (active === "local-heuristic") {
    const ollama = await detectLocalOllama(true);
    return {
      connected: false,
      provider: "local-heuristic",
      ollamaServerReachable: ollama.serverReachable,
      ollamaModels: ollama.models,
      message: ollama.serverReachable && ollama.models.length === 0
        ? "Ollama server is running, but no models are pulled yet. Run: ollama pull qwen2.5:7b"
        : "No AI provider active. Start Ollama (ollama serve) or add a free Gemini/Groq API key."
    };
  }
  const start = Date.now();
  const res = await callLLM("Reply briefly.", "Respond with JSON: {\"ok\": true, \"status\": \"ready\"}");
  return {
    connected: true,
    provider: res.provider,
    latencyMs: Date.now() - start,
    message: `Connected to ${res.provider} in ${Date.now() - start}ms`
  };
}

module.exports = {
  getActiveProviderName,
  getActiveProviderNameAsync,
  detectLocalOllama,
  generateFlashcardsFromText,
  generateTestFromText,
  evaluateFeynmanExplanation,
  askStudyTutor,
  gradeShortAnswer,
  explainAtLevel,
  extractConceptsAndEdges,
  generate3DAssemblySpec,
  testConnection,
  stripMarkdown,
  extractKeywords
};
