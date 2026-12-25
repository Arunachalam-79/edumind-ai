const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const User = require("../models/User");
const Course = require("../models/Course");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Assignment = require("../models/AssignmentSubmission");
const AIRecommendation = require("../models/AIRecommendation");

// @route   GET /api/dashboard/student
router.get("/student", protect, authorize("student"), async (req, res) => {
  try {
    const student = await User.findById(req.user._id).populate("enrolledCourses", "title description");
    const results = await QuizResult.find({ student: req.user._id }).sort({ createdAt: -1 }).limit(10);
    const recommendation = await AIRecommendation.findOne({ student: req.user._id }).sort({ createdAt: -1 });
    const pendingSubmissions = await Assignment.find({ student: req.user._id, status: "submitted" });

    const overallScore =
      results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length) : 0;

    res.json({
      courses: student.enrolledCourses,
      overallScore,
      recentResults: results,
      weakTopics: recommendation?.weakTopics || [],
      recommendedTopics: recommendation?.recommendedTopics || [],
      pendingSubmissions: pendingSubmissions.length,
      learningStreak: student.learningStreak,
      achievements: student.achievements,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load student dashboard", error: err.message });
  }
});

// @route   GET /api/dashboard/faculty
router.get("/faculty", protect, authorize("faculty"), async (req, res) => {
  try {
    const courses = await Course.find({ faculty: req.user._id }).populate("students", "name email");
    const courseIds = courses.map((c) => c._id);
    const quizzes = await Quiz.find({ course: { $in: courseIds } });
    const pendingEvaluations = await Assignment.find({
      assignment: { $exists: true },
      status: "submitted",
    }).countDocuments();

    const totalStudents = new Set(courses.flatMap((c) => c.students.map((s) => String(s._id)))).size;

    res.json({
      courses,
      totalCourses: courses.length,
      totalStudents,
      totalQuizzes: quizzes.length,
      pendingEvaluations,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load faculty dashboard", error: err.message });
  }
});

// @route   GET /api/dashboard/admin
router.get("/admin", protect, authorize("admin"), async (req, res) => {
  try {
    const [totalStudents, totalFaculty, totalCourses, results] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "faculty" }),
      Course.countDocuments(),
      QuizResult.find(),
    ]);

    const averageScore =
      results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length) : 0;

    res.json({
      totalStudents,
      totalFaculty,
      totalCourses,
      averageScore,
      activeUsers: totalStudents + totalFaculty,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to load admin dashboard", error: err.message });
  }
});

module.exports = router;
