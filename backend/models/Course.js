const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    tags: [{ type: String }], // e.g. ["Cloud Computing", "Python"]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);
