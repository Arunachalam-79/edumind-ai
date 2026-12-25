const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    type: {
      type: String,
      enum: ["course_completion", "quiz_completion", "achievement"],
      required: true,
    },
    title: { type: String, required: true }, // e.g. "Cloud Computing — Course Completion"
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz" }, // set for quiz_completion certificates
    score: { type: Number }, // the score that earned it, if applicable
    fileUrl: { type: String, required: true }, // PDF stored in cloud storage
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Certificate", certificateSchema);
