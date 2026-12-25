const express = require("express");
const router = express.Router();
const Material = require("../models/Material");
const Course = require("../models/Course");
const { upload, uploadFile } = require("../middleware/upload");
const { protect, authorize } = require("../middleware/auth");
const aiService = require("../services/aiService");

// @route   POST /api/materials/:courseId   (faculty uploads a file)
router.post(
  "/:courseId",
  protect,
  authorize("faculty", "admin"),
  upload.single("file"),
  async (req, res) => {
    try {
      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json({ message: "Course not found" });
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });

      const fileUrl = await uploadFile(req.file, "materials");

      const material = await Material.create({
        course: course._id,
        title: req.body.title || req.file.originalname,
        fileUrl,
        fileType: req.body.fileType || "pdf",
        uploadedBy: req.user._id,
      });

      res.status(201).json(material);
    } catch (err) {
      res.status(500).json({ message: "Failed to upload material", error: err.message });
    }
  }
);

// @route   GET /api/materials/:courseId   (list materials for a course)
router.get("/:courseId", protect, async (req, res) => {
  try {
    const materials = await Material.find({ course: req.params.courseId }).sort({ createdAt: -1 });
    res.json(materials);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch materials", error: err.message });
  }
});

// @route   POST /api/materials/:materialId/summarize   (AI Notes Summarizer - Module 5)
router.post("/:materialId/summarize", protect, async (req, res) => {
  try {
    const material = await Material.findById(req.params.materialId);
    if (!material) return res.status(404).json({ message: "Material not found" });

    // In a real implementation you'd extract text from the actual file first.
    const summary = await aiService.summarizeText(req.body.text || "", material.title);

    material.aiSummary = summary.shortNotes;
    await material.save();

    res.json(summary);
  } catch (err) {
    res.status(500).json({ message: "Failed to generate summary", error: err.message });
  }
});

module.exports = router;
