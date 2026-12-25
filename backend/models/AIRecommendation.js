const mongoose = require("mongoose");

const aiRecommendationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    weakTopics: [{ type: String }],
    strongTopics: [{ type: String }],
    recommendedTopics: [{ type: String }],
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AIRecommendation", aiRecommendationSchema);
