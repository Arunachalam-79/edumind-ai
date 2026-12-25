const express = require("express");
const router = express.Router();
const Course = require("../models/Course");
const User = require("../models/User");
const { protect, authorize } = require("../middleware/auth");

// @route   POST /api/courses   (faculty only)
router.post("/", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const { title, description, tags } = req.body;
    if (!title) return res.status(400).json({ message: "Course title is required" });

    const course = await Course.create({
      title,
      description,
      tags: tags || [],
      faculty: req.user._id,
    });

    await User.findByIdAndUpdate(req.user._id, { $push: { coursesCreated: course._id } });

    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ message: "Failed to create course", error: err.message });
  }
});

// @route   GET /api/courses   (all logged-in users; students see all available courses)
router.get("/", protect, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("faculty", "name email")
      .select("-students")
      .sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch courses", error: err.message });
  }
});

// @route   GET /api/courses/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("faculty", "name email")
      .populate("students", "name email");
    if (!course) return res.status(404).json({ message: "Course not found" });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch course", error: err.message });
  }
});

// @route   PUT /api/courses/:id   (owning faculty or admin only)
router.put("/:id", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role !== "admin" && String(course.faculty) !== String(req.user._id)) {
      return res.status(403).json({ message: "You do not own this course" });
    }

    const { title, description, tags } = req.body;
    if (title) course.title = title;
    if (description !== undefined) course.description = description;
    if (tags) course.tags = tags;

    await course.save();
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: "Failed to update course", error: err.message });
  }
});

// @route   DELETE /api/courses/:id   (owning faculty or admin only)
router.delete("/:id", protect, authorize("faculty", "admin"), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (req.user.role !== "admin" && String(course.faculty) !== String(req.user._id)) {
      return res.status(403).json({ message: "You do not own this course" });
    }
    await course.deleteOne();
    res.json({ message: "Course deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete course", error: err.message });
  }
});

// @route   POST /api/courses/:id/enroll   (student only)
router.post("/:id/enroll", protect, authorize("student"), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: "Course not found" });

    if (course.students.includes(req.user._id)) {
      return res.status(400).json({ message: "Already enrolled in this course" });
    }

    course.students.push(req.user._id);
    await course.save();
    await User.findByIdAndUpdate(req.user._id, { $push: { enrolledCourses: course._id } });

    res.json({ message: "Enrolled successfully", course });
  } catch (err) {
    res.status(500).json({ message: "Failed to enroll", error: err.message });
  }
});

module.exports = router;
