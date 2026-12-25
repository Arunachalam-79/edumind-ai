const express = require("express");
const router = express.Router();
const aiService = require("../services/aiService");
const AIRecommendation = require("../models/AIRecommendation");
const { protect } = require("../middleware/auth");

// @route   GET /api/ai/status   (lets the frontend know if AI is really configured or running on stub data)
router.get("/status", protect, (req, res) => {
  const live = process.env.AI_PROVIDER === "gemini" && !!process.env.AI_API_KEY;
  res.json({ live });
});

// @route   POST /api/ai/summarize   (Module 5 - AI Notes Summarizer)
router.post("/summarize", protect, async (req, res) => {
  try {
    const { text, title } = req.body;
    const summary = await aiService.summarizeText(text || "", title || "Untitled");
    res.json(summary);
  } catch (err) {
    console.error("Summarizer error:", err);
    res.status(500).json({ message: "Summarization failed", error: err.message });
  }
});

// @route   POST /api/ai/doubt-solver   (Module 10 - AI Doubt Solver)
router.post("/doubt-solver", protect, async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ message: "question is required" });
    const answer = await aiService.solveDoubt(question);
    res.json(answer);
  } catch (err) {
    console.error("Doubt solver error:", err); // full detail in the server terminal
    res.status(500).json({ message: "Doubt solver failed", error: err.message });
  }
});

// @route   GET /api/ai/recommendations   (Module 7 - latest recommendation for logged-in student)
router.get("/recommendations", protect, async (req, res) => {
  try {
    const latest = await AIRecommendation.findOne({ student: req.user._id }).sort({ createdAt: -1 });
    res.json(latest || { weakTopics: [], strongTopics: [], recommendedTopics: [] });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch recommendations", error: err.message });
  }
});

module.exports = router;
