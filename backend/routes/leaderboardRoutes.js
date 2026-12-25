const express = require("express");
const router = express.Router();
const QuizResult = require("../models/QuizResult");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

// @route   GET /api/leaderboard
// @desc    Top students ranked by average quiz score (Module 13)
router.get("/", protect, async (req, res) => {
  try {
    const rankings = await QuizResult.aggregate([
      {
        $group: {
          _id: "$student",
          averageScore: { $avg: "$score" },
          quizzesTaken: { $sum: 1 },
          totalCorrect: { $sum: "$correctCount" },
        },
      },
      { $sort: { averageScore: -1 } },
      { $limit: 20 },
    ]);

    const studentIds = rankings.map((r) => r._id);
    const students = await User.find({ _id: { $in: studentIds } }).select("name learningStreak");
    const studentMap = Object.fromEntries(students.map((s) => [String(s._id), s]));

    const leaderboard = rankings
      .filter((r) => studentMap[String(r._id)]) // guard against deleted users
      .map((r, idx) => ({
        rank: idx + 1,
        studentId: r._id,
        name: studentMap[String(r._id)].name,
        averageScore: Math.round(r.averageScore),
        quizzesTaken: r.quizzesTaken,
        learningStreak: studentMap[String(r._id)].learningStreak || 0,
      }));

    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ message: "Failed to build leaderboard", error: err.message });
  }
});

module.exports = router;
