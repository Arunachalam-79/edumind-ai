const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fileUrl: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    marks: { type: Number, default: null },
    feedback: { type: String, default: "" },
    status: { type: String, enum: ["submitted", "evaluated"], default: "submitted" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AssignmentSubmission", submissionSchema);
