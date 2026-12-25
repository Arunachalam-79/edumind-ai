const express = require("express");
const router = express.Router();
const Assignment = require("../models/Assignment");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const Course = require("../models/Course");
const Notification = require("../models/Notification");
const { upload, uploadFile } = require("../middleware/upload");
const { protect, authorize } = require("../middleware/auth");
const emailService = require("../services/emailService");

// @route   POST /api/assignments   (faculty creates an assignment)
router.post("/", protect, authorize("faculty", "admin"), upload.single("file"), async (req, res) => {
  try {
    const { course, title, description, dueDate } = req.body;
    if (!course || !title || !dueDate) {
      return res.status(400).json({ message: "course, title, and dueDate are required" });
    }

    const fileUrl = req.file ? await uploadFile(req.file, "assignments") : "";

    const assignment = await Assignment.create({
      course,
      title,
      description,
      dueDate,
      fileUrl,
      createdBy: req.user._id,
    });

    // Notify enrolled students (Module 12 — Assignment Reminder)
    const courseDoc = await Course.findById(course).populate("students", "name email");
    if (courseDoc) {
      Promise.all(
        courseDoc.students.map(async (student) => {
          await Notification.create({
            user: student._id,
            type: "assignment_reminder",
            title: `New assignment: ${title}`,
            message: `Due ${new Date(dueDate).toLocaleDateString()}`,
            course: courseDoc._id,
          });
          try {
            await emailService.sendAssignmentEmail(student.email, student.name, title, courseDoc.title, dueDate);
          } catch (err) {
            console.error(`Failed to email ${student.email}:`, err.message);
          }
        })
      ).catch((err) => console.error("Assignment notification error:", err));
    }

    res.status(201).json(assignment);
  } catch (err) {
    res.status(500).json({ message: "Failed to create assignment", error: err.message });
  }
});

// @route   GET /api/assignments/course/:courseId
router.get("/course/:courseId", protect, async (req, res) => {
  try {
    const assignments = await Assignment.find({ course: req.params.courseId }).sort({ dueDate: 1 });
    res.json(assignments);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch assignments", error: err.message });
  }
});

// @route   POST /api/assignments/:id/submit   (student submits)
router.post("/:id/submit", protect, authorize("student"), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const fileUrl = await uploadFile(req.file, "submissions");

    const submission = await AssignmentSubmission.create({
      assignment: req.params.id,
      student: req.user._id,
      fileUrl,
    });

    res.status(201).json(submission);
  } catch (err) {
    res.status(500).json({ message: "Failed to submit assignment", error: err.message });
  }
});

// @route   GET /api/assignments/:id/submissions   (faculty views all submissions)
router.get("/:id/submissions", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const submissions = await AssignmentSubmission.find({ assignment: req.params.id }).populate(
      "student",
      "name email"
    );
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch submissions", error: err.message });
  }
});

// @route   PUT /api/assignments/submissions/:submissionId/evaluate   (faculty grades)
router.put(
  "/submissions/:submissionId/evaluate",
  protect,
  authorize("faculty", "admin"),
  async (req, res) => {
    try {
      const { marks, feedback } = req.body;
      const submission = await AssignmentSubmission.findByIdAndUpdate(
        req.params.submissionId,
        { marks, feedback, status: "evaluated" },
        { new: true }
      );
      if (!submission) return res.status(404).json({ message: "Submission not found" });
      res.json(submission);
    } catch (err) {
      res.status(500).json({ message: "Failed to evaluate submission", error: err.message });
    }
  }
);

// @route   GET /api/assignments/submissions/mine   (student's own submissions)
router.get("/submissions/mine", protect, authorize("student"), async (req, res) => {
  try {
    const submissions = await AssignmentSubmission.find({ student: req.user._id }).populate(
      "assignment",
      "title dueDate"
    );
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch submissions", error: err.message });
  }
});

module.exports = router;
