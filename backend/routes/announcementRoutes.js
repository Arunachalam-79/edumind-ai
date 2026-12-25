const express = require("express");
const router = express.Router();
const Announcement = require("../models/Announcement");
const Course = require("../models/Course");
const Notification = require("../models/Notification");
const { protect, authorize } = require("../middleware/auth");
const emailService = require("../services/emailService");

// @route   POST /api/announcements   (faculty posts an announcement to a course)
router.post("/", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const { course: courseId, title, message } = req.body;
    if (!courseId || !title || !message) {
      return res.status(400).json({ message: "course, title, and message are required" });
    }

    const course = await Course.findById(courseId).populate("students", "name email");
    if (!course) return res.status(404).json({ message: "Course not found" });

    const announcement = await Announcement.create({
      course: courseId,
      postedBy: req.user._id,
      title,
      message,
    });

    // Notify every enrolled student — in-app always, email best-effort
    await Promise.all(
      course.students.map(async (student) => {
        await Notification.create({
          user: student._id,
          type: "announcement",
          title: `${course.title}: ${title}`,
          message,
          course: course._id,
        });

        try {
          await emailService.sendAnnouncementEmail(student.email, student.name, title, message, course.title);
        } catch (err) {
          console.error(`Failed to email ${student.email}:`, err.message);
          // Don't fail the whole request just because one email failed
        }
      })
    );

    res.status(201).json({ announcement, notifiedStudents: course.students.length });
  } catch (err) {
    console.error("Announcement error:", err);
    res.status(500).json({ message: "Failed to post announcement", error: err.message });
  }
});

// @route   GET /api/announcements/course/:courseId
router.get("/course/:courseId", protect, async (req, res) => {
  try {
    const announcements = await Announcement.find({ course: req.params.courseId })
      .populate("postedBy", "name")
      .sort({ createdAt: -1 });
    res.json(announcements);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch announcements", error: err.message });
  }
});

module.exports = router;
