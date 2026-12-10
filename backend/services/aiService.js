/**
 * MemoraXR Adaptive AI & Offline Study Intelligence Service
 *
 * Supports:
 *  - Google Gemini (GEMINI_API_KEY)
 *  - Groq Cloud (GROQ_API_KEY)
 *  - Local Ollama (OLLAMA_URL / OLLAMA_MODEL)
 *  - Built-in Deterministic NLP / Heuristic Engine (zero keys, works offline)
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

async function callLLM(systemPrompt, userPrompt) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const ollamaUrl = process.env.OLLAMA_URL;

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.3 }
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
        temperature: 0.3,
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

  if (ollamaUrl) {
    const model = process.env.OLLAMA_MODEL || "llama3.2";
    const endpoint = ollamaUrl.replace(/\/$/, "") + "/api/chat";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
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
    return { provider: `ollama:${model}`, text };
  }

  return null;
}

function getActiveProviderName() {
  if (process.env.GEMINI_API_KEY) return `gemini:${process.env.GEMINI_MODEL || "gemini-2.0-flash"}`;
  if (process.env.GROQ_API_KEY) return `groq:${process.env.GROQ_MODEL || "llama-3.3-70b-versatile"}`;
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

  // Deterministic Local Fallback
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
      `Create ${safeCount} diagnostic multiple-choice questions testing deep understanding (not trivial wording) of "${title}".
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

  // Deterministic Local Fallback (strictly uses real terms from user's notes — zero fabricated distractors)
  const pairs = extractKeyValueBullets(markdownText);
  const sentences = extractSentences(markdownText);
  const keywords = extractKeywords(markdownText, 16);
  const questions = [];

  for (let i = 0; i < pairs.length && questions.length < safeCount; i++) {
    const target = pairs[i];
    const distractors = pairs
      .filter((_, idx) => idx !== i)
      .map(p => p.detail)
      .slice(0, 3);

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

// ── 3. Feynman Technique Evaluation ──────────────────────────────────────────
async function evaluateFeynmanExplanation(topicTitle, referenceMarkdown, userExplanation) {
  const userText = String(userExplanation || "").trim();
  if (userText.length < 10) {
    return {
      provider: "local-heuristic",
      clarityScore: 10,
      completenessScore: 5,
      overallScore: 8,
      strengths: [],
      missingConcepts: ["Explanation is too brief to evaluate."],
      jargonFlags: [],
      misconceptions: ["Try explaining the mechanism step-by-step in your own everyday words."],
      simplifiedFeedback: "Write or speak at least 2-3 sentences explaining the 'why' and 'how' as if teaching a curious friend.",
      suggestedNextStep: "Re-read the summary notes, close them, and explain again."
    };
  }

  try {
    const llm = await callLLM(
      "You are Richard Feynman evaluating a student's plain-language explanation. Output ONLY valid JSON.",
      `Topic: "${topicTitle}"
Reference Material:
${String(referenceMarkdown || "").slice(0, 6000)}

Student's Explanation:
"${userText.slice(0, 3000)}"

Evaluate strictly for gaps, circular jargon (terms used without explaining), and factual misconceptions.
Return JSON:
{
  "clarityScore": 0-100,
  "completenessScore": 0-100,
  "overallScore": 0-100,
  "strengths": ["..."],
  "missingConcepts": ["..."],
  "jargonFlags": ["unexplained term -> ask student what it means simply"],
  "misconceptions": ["..."],
  "simplifiedFeedback": "2-4 sentence encouraging correction & plain analogy teaching the missing piece",
  "suggestedNextStep": "one specific drill or action"
}`
    );
    if (llm) {
      const parsed = parseJsonFromLLM(llm.text);
      return {
        provider: llm.provider,
        clarityScore: Number(parsed.clarityScore) || 70,
        completenessScore: Number(parsed.completenessScore) || 70,
        overallScore: Number(parsed.overallScore) || 70,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        missingConcepts: Array.isArray(parsed.missingConcepts) ? parsed.missingConcepts : [],
        jargonFlags: Array.isArray(parsed.jargonFlags) ? parsed.jargonFlags : [],
        misconceptions: Array.isArray(parsed.misconceptions) ? parsed.misconceptions : [],
        simplifiedFeedback: String(parsed.simplifiedFeedback || ""),
        suggestedNextStep: String(parsed.suggestedNextStep || "")
      };
    }
  } catch (err) {
    console.warn("[AI] Feynman LLM fallback:", err.message);
  }

  // Deterministic Local Feynman Analyzer
  const refKeywords = extractKeywords(referenceMarkdown, 10);
  const refPairs = extractKeyValueBullets(referenceMarkdown);
  const lowerUser = userText.toLowerCase();
  const wordCount = userText.split(/\s+/).filter(Boolean).length;

  const covered = refKeywords.filter(k => lowerUser.includes(k));
  const missing = refKeywords.filter(k => !lowerUser.includes(k)).slice(0, 4);

  // Detect causal/explanatory markers ("because", "so", "which causes", "for example", "means")
  const hasReasoning = /\b(because|therefore|so that|causes|leads to|means|like|for example|imagine|works by)\b/i.test(userText);
  const avgSentenceLen = wordCount / Math.max(1, userText.split(/[.!?]+/).filter(s => s.trim()).length);

  // Check if user dropped technical terms without causal explanation
  const jargonFlags = refPairs
    .filter(p => lowerUser.includes(p.term.toLowerCase()) && wordCount < 45)
    .map(p => `You mentioned "${p.term}" — try unpacking what it actually does without using the label.`);

  const coverageRatio = refKeywords.length > 0 ? covered.length / refKeywords.length : (wordCount > 25 ? 0.7 : 0.4);
  const completenessScore = Math.min(100, Math.round(coverageRatio * 85 + (wordCount >= 35 ? 15 : 5)));
  const clarityScore = Math.min(100, Math.round((hasReasoning ? 60 : 35) + (avgSentenceLen <= 28 ? 25 : 15) + (jargonFlags.length === 0 ? 15 : 0)));
  const overallScore = Math.round((completenessScore * 0.55) + (clarityScore * 0.45));

  const strengths = [];
  if (covered.length > 0) strengths.push(`Captured key ideas: ${covered.slice(0, 4).join(", ")}.`);
  if (hasReasoning) strengths.push("Used cause-and-effect reasoning rather than pure memorization.");
  if (wordCount >= 30) strengths.push("Gave a solid multi-step walkthrough in your own words.");

  const missingDetails = missing.map(k => {
    const matchingSentence = extractSentences(referenceMarkdown).find(s => s.toLowerCase().includes(k));
    return matchingSentence ? `Missing "${k}": ${matchingSentence}` : `Consider explaining how "${k}" fits into ${topicTitle}.`;
  });

  const misconceptions = [];
  if (!hasReasoning) {
    misconceptions.push("Explanation reads like a list of facts rather than explaining WHY the mechanism happens.");
  }

  return {
    provider: "local-heuristic",
    clarityScore,
    completenessScore,
    overallScore,
    strengths,
    missingConcepts: missingDetails,
    jargonFlags,
    misconceptions,
    simplifiedFeedback: missing.length > 0
      ? `Good effort! You nailed ${covered.length}/${Math.max(1, refKeywords.length)} core ideas. To make this airtight, weave in ${missing.slice(0, 3).join(", ")} and explain how one step causes the next.`
      : `Strong plain-language explanation! Try linking "${topicTitle}" to a concrete real-world example or contrasting case to lock it in.`,
    suggestedNextStep: overallScore < 70
      ? "Review the missing concepts above, then do a 2-minute second Feynman pass."
      : "Lock in retention with an active-recall flashcard or interleaved quiz."
  };
}

// ── 4. Teach at the Right Level + Elaboration Prompts ────────────────────────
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
    keyTakeaways: pairs.length > 0
      ? pairs.slice(0, 4).map(p => `${p.term}: ${p.detail}`)
      : sentences.slice(0, 4),
    elaborationPrompts: [
      `Why does ${topicTitle} work this way, and what would fail if ${keywords[0] || "its primary mechanism"} were removed?`,
      `How does ${topicTitle} connect to or contrast with another topic in your bundle?`
    ]
  };
}

// ── 5. Extract Knowledge Graph Nodes & Edges from Raw Material ───────────────
async function extractConceptsAndEdges(title, markdownText) {
  try {
    const llm = await callLLM(
      "You extract structured concept maps from study material. Output ONLY valid JSON.",
      `Extract 3-6 key sub-topics and relationships from "${title}".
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

  // Deterministic Markdown heading splitter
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
  if (current.lines.join("\n").trim() || sections.length === 0) {
    sections.push(current);
  }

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
Allowed shapes: "box", "sphere", "torus", "octahedron".
Coordinates are in meters (center X=0, ground Y=0, up is +Y, Z=0). Colors are RGB floats [0..1, 0..1, 0..1].
Return ONLY JSON array:
[{"shape":"sphere","size":[0.4],"translation":[0,0.8,0],"color":[0.9,0.5,0.2]}]`
  );
  if (!llm) return null;
  const parsed = parseJsonFromLLM(llm.text);
  return Array.isArray(parsed) ? parsed : (parsed.parts || null);
}

async function testConnection() {
  const active = getActiveProviderName();
  if (active === "local-heuristic") {
    return {
      connected: false,
      provider: "local-heuristic",
      message: "No external AI key or Ollama URL configured. Running deterministic offline text analysis."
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
  generateFlashcardsFromText,
  generateTestFromText,
  evaluateFeynmanExplanation,
  explainAtLevel,
  extractConceptsAndEdges,
  generate3DAssemblySpec,
  testConnection,
  stripMarkdown,
  extractKeywords
};
