/**
 * AI Service
 * -----------
 * This module centralizes every AI call in the app (summarizer, quiz
 * generator, doubt solver, recommendations). It's built for Google's
 * Gemini API using the Interactions API (client.interactions.create),
 * which is Google's current recommended interface as of mid-2026 —
 * the older generateContent/models.* interface and gemini-2.x model
 * versions have been deprecated for new API keys.
 *
 * Behavior:
 *   - If AI_PROVIDER=gemini and AI_API_KEY is set in backend/.env,
 *     every call goes to the real Gemini API.
 *   - Otherwise (no key, or AI_PROVIDER=stub), every function falls back
 *     to realistic mock data automatically — so the app still runs with
 *     zero setup.
 *
 * Get a free Gemini API key at: https://aistudio.google.com/apikey
 */

const isConfigured = () =>
  process.env.AI_PROVIDER === "gemini" && !!process.env.AI_API_KEY;

let geminiClient = null;
function getClient() {
  if (!geminiClient) {
    const { GoogleGenAI } = require("@google/genai");
    geminiClient = new GoogleGenAI({ apiKey: process.env.AI_API_KEY });
  }
  return geminiClient;
}

const MODEL = "gemini-3.5-flash";

function isOverloadError(err) {
  return err.status === 503 || /overload|unavailable/i.test(err.message || "");
}

// Calls Gemini's Interactions API and expects a JSON object/array back.
// Retries with exponential backoff on transient overload (503) errors.
async function callGeminiForJSON(prompt, maxRetries = 5) {
  const client = getClient();
  let lastErr;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await client.interactions.create({
        model: MODEL,
        input: prompt,
        response_format: { type: "text", mime_type: "application/json" },
      });

      const raw = (interaction.output_text || "").trim();

      try {
        return JSON.parse(raw);
      } catch (err) {
        throw new Error(`AI returned invalid JSON: ${err.message}. Raw response: ${raw.slice(0, 300)}`);
      }
    } catch (err) {
      lastErr = err;
      if (!isOverloadError(err) || attempt === maxRetries) throw err;

      const waitMs = Math.min(30000, 1000 * 2 ** (attempt - 1)) + Math.random() * 500;
      console.warn(`Gemini overloaded (attempt ${attempt}/${maxRetries}), retrying in ${Math.round(waitMs)}ms...`);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
  throw lastErr;
}

// ---- 1. AI Notes Summarizer ------------------------------------------------
async function summarizeText(rawText = "", title = "Untitled Material") {
  if (!isConfigured()) {
    return {
      title,
      keyPoints: [
        "This is a placeholder key point extracted from the uploaded material.",
        "Set AI_PROVIDER=gemini and AI_API_KEY in backend/.env to generate this for real.",
        "Key definitions, formulas, and important terms would appear here.",
      ],
      shortNotes:
        `[STUB SUMMARY] This is a mock 5-point summary generated for "${title}". ` +
        `Configure a real AI provider in backend/.env to get an actual condensed, exam-ready summary.`,
      examPrepNotes: ["Focus area 1 (stub)", "Focus area 2 (stub)", "Focus area 3 (stub)"],
    };
  }

  if (!rawText.trim()) {
    throw new Error("No text provided to summarize");
  }

  const prompt = `You are an exam-prep assistant for a learning platform called EduMind AI.
Summarize the following study material titled "${title}" for a student preparing for exams.

Respond with ONLY a raw JSON object (no markdown, no code fences, no preamble) in exactly this shape:
{
  "title": "string",
  "keyPoints": ["string", "string", "string"],
  "shortNotes": "a concise paragraph, 4-6 sentences, condensing the material",
  "examPrepNotes": ["string", "string", "string"]
}

Material:
"""
${rawText.slice(0, 12000)}
"""`;

  const result = await callGeminiForJSON(prompt);
  return { title, ...result };
}

// ---- 2. AI Quiz Generator ---------------------------------------------------
async function generateQuiz(topic = "General", numQuestions = { mcq: 10, trueFalse: 5, fillBlank: 5, long: 2 }) {
  if (!isConfigured()) {
    const questions = [];
    for (let i = 1; i <= numQuestions.mcq; i++) {
      questions.push({
        type: "mcq",
        question: `[STUB] Sample MCQ #${i} about ${topic}?`,
        options: ["Option A", "Option B", "Option C", "Option D"],
        correctAnswer: "Option A",
        topic,
        explanation: "Stub explanation — configure AI_PROVIDER in backend/.env for real questions.",
      });
    }
    for (let i = 1; i <= numQuestions.trueFalse; i++) {
      questions.push({
        type: "true_false",
        question: `[STUB] True/False statement #${i} about ${topic}.`,
        options: ["True", "False"],
        correctAnswer: "True",
        topic,
        explanation: "Stub explanation.",
      });
    }
    for (let i = 1; i <= numQuestions.fillBlank; i++) {
      questions.push({
        type: "fill_blank",
        question: `[STUB] ${topic} fill-in-the-blank question #${i}: ____ is a key concept.`,
        options: [],
        correctAnswer: "answer",
        topic,
        explanation: "Stub explanation.",
      });
    }
    for (let i = 1; i <= numQuestions.long; i++) {
      questions.push({
        type: "long",
        question: `[STUB] Explain a key concept #${i} related to ${topic}.`,
        options: [],
        correctAnswer: "N/A — manually graded",
        topic,
        explanation: "Long-answer questions require manual/faculty grading.",
      });
    }
    return questions;
  }

  const prompt = `You are a quiz generator for a learning platform called EduMind AI.
Generate an exam-quality quiz on the topic "${topic}".

Create exactly:
- ${numQuestions.mcq} multiple choice questions (type: "mcq", with 4 options each)
- ${numQuestions.trueFalse} true/false questions (type: "true_false", options must be ["True","False"])
- ${numQuestions.fillBlank} fill-in-the-blank questions (type: "fill_blank", options: [])
- ${numQuestions.long} long-answer questions (type: "long", options: [], correctAnswer: "N/A — manually graded")

Respond with ONLY a raw JSON array (no markdown, no code fences, no preamble) where each element is:
{
  "type": "mcq" | "true_false" | "fill_blank" | "long",
  "question": "string",
  "options": ["string", ...],
  "correctAnswer": "string (must exactly match one of the options for mcq/true_false)",
  "topic": "${topic}",
  "explanation": "1-2 sentence explanation of the correct answer"
}`;

  const result = await callGeminiForJSON(prompt);
  return Array.isArray(result) ? result : result.questions || [];
}

// ---- 3. AI Doubt Solver -----------------------------------------------------
async function solveDoubt(question = "") {
  if (!isConfigured()) {
    return {
      question,
      explanation: `[STUB ANSWER] This is a placeholder explanation for: "${question}". Configure AI_PROVIDER in backend/.env for a real answer.`,
      examples: ["Example 1 (stub)", "Example 2 (stub)"],
      advantages: ["Advantage 1 (stub)"],
      disadvantages: ["Disadvantage 1 (stub)"],
    };
  }

  const prompt = `You are an AI tutor for a learning platform called EduMind AI, answering a student's doubt.

Student's question: "${question}"

Respond with ONLY a raw JSON object (no markdown, no code fences, no preamble) in exactly this shape:
{
  "question": "${question.replace(/"/g, '\\"')}",
  "explanation": "a clear, simple explanation in 3-5 sentences",
  "examples": ["string", "string"],
  "advantages": ["string"],
  "disadvantages": ["string"]
}
If the question doesn't naturally have advantages/disadvantages (e.g. a pure definition), return empty arrays for those fields instead of forcing irrelevant content.`;

  return callGeminiForJSON(prompt);
}

// ---- 4. AI Learning Recommendations ----------------------------------------
// Rule-based (not an LLM call) — looks at real quiz results and recommends
// topics the student is weakest in. No AI provider needed for this one.
function computeRecommendations(topicScores = {}) {
  const entries = Object.entries(topicScores);
  if (entries.length === 0) {
    return { weakTopics: [], strongTopics: [], recommendedTopics: [] };
  }

  const sorted = [...entries].sort((a, b) => a[1] - b[1]);
  const weakTopics = sorted.filter(([, score]) => score < 60).map(([topic]) => topic);
  const strongTopics = sorted.filter(([, score]) => score >= 80).map(([topic]) => topic);
  const recommendedTopics = weakTopics.length > 0 ? weakTopics : sorted.slice(0, 2).map(([topic]) => topic);

  return { weakTopics, strongTopics, recommendedTopics };
}

module.exports = {
  summarizeText,
  generateQuiz,
  solveDoubt,
  computeRecommendations,
};
