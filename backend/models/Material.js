const mongoose = require("mongoose");

const materialSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileType: { type: String, default: "pdf" }, // pdf, ppt, doc, image, video
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    aiSummary: { type: String, default: "" }, // cached AI-generated summary
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);
