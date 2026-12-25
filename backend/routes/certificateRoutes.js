const express = require("express");
const router = express.Router();
const Certificate = require("../models/Certificate");
const QuizResult = require("../models/QuizResult");
const Course = require("../models/Course");
const { protect, authorize } = require("../middleware/auth");
const { generateCertificatePDF } = require("../services/certificateService");

// @route   POST /api/certificates/quiz/:quizResultId
// @desc    Generate a "Quiz Completion" certificate for a passing quiz result (score >= 70%)
router.post("/quiz/:quizResultId", protect, authorize("student"), async (req, res) => {
  try {
    const result = await QuizResult.findById(req.params.quizResultId)
      .populate("course", "title")
      .populate("quiz", "title");

    if (!result) return res.status(404).json({ message: "Quiz result not found" });
    if (String(result.student) !== String(req.user._id)) {
      return res.status(403).json({ message: "This isn't your quiz result" });
    }
    if (result.score < 70) {
      return res.status(400).json({ message: "A score of 70% or higher is required to earn a certificate" });
    }

    // Avoid issuing duplicates for the same quiz result
    const existing = await Certificate.findOne({ student: req.user._id, quiz: result.quiz._id, type: "quiz_completion" });
    if (existing) return res.json(existing);

    const title = `${result.course.title} — ${result.quiz.title}`;
    const fileUrl = await generateCertificatePDF({
      studentName: req.user.name,
      title,
      subtitle: `Score achieved: ${result.score}%`,
      dateStr: new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    });

    const certificate = await Certificate.create({
      student: req.user._id,
      course: result.course._id,
      type: "quiz_completion",
      title,
      quiz: result.quiz._id,
      score: result.score,
      fileUrl,
    });

    res.status(201).json(certificate);
  } catch (err) {
    console.error("Certificate generation error:", err);
    res.status(500).json({ message: "Failed to generate certificate", error: err.message });
  }
});

// @route   POST /api/certificates/course/:courseId
// @desc    Generate a "Course Completion" certificate (student must be enrolled and have at least one passing quiz in the course)
router.post("/course/:courseId", protect, authorize("student"), async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (!course.students.some((s) => String(s) === String(req.user._id))) {
      return res.status(403).json({ message: "You must be enrolled in this course" });
    }

    const passingResult = await QuizResult.findOne({
      student: req.user._id,
      course: course._id,
      score: { $gte: 70 },
    });
    if (!passingResult) {
      return res.status(400).json({ message: "Complete at least one quiz with a score of 70% or higher in this course first" });
    }

    const existing = await Certificate.findOne({ student: req.user._id, course: course._id, type: "course_completion" });
    if (existing) return res.json(existing);

    const fileUrl = await generateCertificatePDF({
      studentName: req.user.name,
      title: `${course.title} — Course Completion`,
      subtitle: "for demonstrating proficiency in course material",
      dateStr: new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    });

    const certificate = await Certificate.create({
      student: req.user._id,
      course: course._id,
      type: "course_completion",
      title: `${course.title} — Course Completion`,
      fileUrl,
    });

    res.status(201).json(certificate);
  } catch (err) {
    console.error("Certificate generation error:", err);
    res.status(500).json({ message: "Failed to generate certificate", error: err.message });
  }
});

// @route   GET /api/certificates/mine
router.get("/mine", protect, authorize("student"), async (req, res) => {
  try {
    const certificates = await Certificate.find({ student: req.user._id })
      .populate("course", "title")
      .sort({ createdAt: -1 });
    res.json(certificates);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch certificates", error: err.message });
  }
});

module.exports = router;
