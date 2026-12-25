const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["mcq", "true_false", "fill_blank", "long"], required: true },
    question: { type: String, required: true },
    options: [{ type: String }], // used for mcq
    correctAnswer: { type: String, required: true },
    topic: { type: String, default: "General" }, // used to compute weak topics
    explanation: { type: String, default: "" },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true },
    generatedByAI: { type: Boolean, default: false },
    questions: [questionSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", quizSchema);
