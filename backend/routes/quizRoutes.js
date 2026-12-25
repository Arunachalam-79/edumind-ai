const express = require("express");
const router = express.Router();
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const AIRecommendation = require("../models/AIRecommendation");
const Notification = require("../models/Notification");
const { protect, authorize } = require("../middleware/auth");
const aiService = require("../services/aiService");

// @route   POST /api/quizzes   (faculty creates a quiz manually)
router.post("/", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const { course, title, questions } = req.body;
    if (!course || !title || !Array.isArray(questions)) {
      return res.status(400).json({ message: "course, title, and questions[] are required" });
    }
    const quiz = await Quiz.create({ course, title, questions, createdBy: req.user._id });
    res.status(201).json(quiz);
  } catch (err) {
    res.status(500).json({ message: "Failed to create quiz", error: err.message });
  }
});

// @route   POST /api/quizzes/generate-ai   (AI Quiz Generator - Module 6)
router.post("/generate-ai", protect, async (req, res) => {
  try {
    const { course, title, topic } = req.body;
    if (!course || !topic) {
      return res.status(400).json({ message: "course and topic are required" });
    }

    const questions = await aiService.generateQuiz(topic);
    const quiz = await Quiz.create({
      course,
      title: title || `${topic} - AI Generated Quiz`,
      generatedByAI: true,
      questions,
      createdBy: req.user._id,
    });

    res.status(201).json(quiz);
  } catch (err) {
    console.error("AI quiz generation error:", err);
    res.status(500).json({ message: "Failed to generate AI quiz", error: err.message });
  }
});

// @route   GET /api/quizzes/course/:courseId
router.get("/course/:courseId", protect, async (req, res) => {
  try {
    const quizzes = await Quiz.find({ course: req.params.courseId }).select("-questions.correctAnswer");
    res.json(quizzes);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch quizzes", error: err.message });
  }
});

// @route   GET /api/quizzes/:id   (fetch quiz for attempting — correctAnswer hidden)
router.get("/:id", protect, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).select("-questions.correctAnswer -questions.explanation");
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json(quiz);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch quiz", error: err.message });
  }
});

// @route   POST /api/quizzes/:id/attempt   (student submits answers, gets instant result)
router.post("/:id/attempt", protect, authorize("student"), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const { answers, timeTakenSeconds } = req.body; // answers: [{ questionId, givenAnswer }]
    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "answers[] is required" });
    }

    const topicScores = {}; // topic -> { correct, total }
    const gradedAnswers = quiz.questions.map((q) => {
      const submitted = answers.find((a) => a.questionId === String(q._id));
      const givenAnswer = submitted?.givenAnswer ?? "";
      const isCorrect =
        q.type !== "long" && givenAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

      if (!topicScores[q.topic]) topicScores[q.topic] = { correct: 0, total: 0 };
      if (q.type !== "long") {
        topicScores[q.topic].total += 1;
        if (isCorrect) topicScores[q.topic].correct += 1;
      }

      return { question: q._id, givenAnswer, isCorrect, topic: q.topic };
    });

    const gradableQuestions = quiz.questions.filter((q) => q.type !== "long");
    const correctCount = gradedAnswers.filter((a) => a.isCorrect).length;
    const score = gradableQuestions.length > 0 ? Math.round((correctCount / gradableQuestions.length) * 100) : 0;

    // Convert topicScores into percentage per topic for recommendation engine
    const topicPercentages = {};
    Object.entries(topicScores).forEach(([topic, { correct, total }]) => {
      topicPercentages[topic] = total > 0 ? Math.round((correct / total) * 100) : 0;
    });
    const { weakTopics, strongTopics, recommendedTopics } = aiService.computeRecommendations(topicPercentages);

    const result = await QuizResult.create({
      student: req.user._id,
      quiz: quiz._id,
      course: quiz.course,
      answers: gradedAnswers,
      score,
      totalQuestions: gradableQuestions.length,
      correctCount,
      weakTopics,
      strongTopics,
      timeTakenSeconds: timeTakenSeconds || 0,
    });

    // Save/update AI recommendation for this student (Module 7)
    await AIRecommendation.create({
      student: req.user._id,
      weakTopics,
      strongTopics,
      recommendedTopics,
    });

    // Module 11/12: let the student know they've earned a certificate
    if (score >= 70) {
      await Notification.create({
        user: req.user._id,
        type: "certificate_earned",
        title: "You're eligible for a certificate! 🎓",
        message: `You scored ${score}% on "${quiz.title}" — head to your certificates page to claim it.`,
        course: quiz.course,
      });
    }

    // Per-question breakdown for the results screen: pairs each question's
    // text/options/correct answer with what the student actually submitted,
    // so the UI can show right vs. wrong per question, not just the total score.
    const breakdown = quiz.questions.map((q) => {
      const graded = gradedAnswers.find((a) => String(a.question) === String(q._id));
      return {
        questionId: q._id,
        type: q.type,
        question: q.question,
        options: q.options,
        topic: q.topic,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        givenAnswer: graded?.givenAnswer || "",
        isCorrect: graded?.isCorrect || false,
      };
    });

    res.status(201).json({ result, weakTopics, strongTopics, recommendedTopics, breakdown });
  } catch (err) {
    res.status(500).json({ message: "Failed to submit quiz attempt", error: err.message });
  }
});

// @route   GET /api/quizzes/results/mine   (student's own quiz history)
router.get("/results/mine", protect, authorize("student"), async (req, res) => {
  try {
    const results = await QuizResult.find({ student: req.user._id })
      .populate("quiz", "title")
      .populate("course", "title")
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch results", error: err.message });
  }
});

module.exports = router;
