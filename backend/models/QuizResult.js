const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, required: true },
    givenAnswer: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false },
    topic: { type: String, default: "General" },
  },
  { _id: false }
);

const quizResultSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    answers: [answerSchema],
    score: { type: Number, required: true }, // percentage
    totalQuestions: { type: Number, required: true },
    correctCount: { type: Number, required: true },
    weakTopics: [{ type: String }],
    strongTopics: [{ type: String }],
    timeTakenSeconds: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QuizResult", quizResultSchema);
