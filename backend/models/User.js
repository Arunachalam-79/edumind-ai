const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["student", "faculty", "admin"], default: "student" },

    // Common profile fields
    department: { type: String, default: "" },
    year: { type: String, default: "" }, // relevant for students
    photoUrl: { type: String, default: "" },
    skills: [{ type: String }],

    // Student-specific
    enrolledCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    achievements: [{ type: String }],
    learningStreak: { type: Number, default: 0 },
    lastActiveDate: { type: Date, default: null },

    // Faculty-specific
    coursesCreated: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
