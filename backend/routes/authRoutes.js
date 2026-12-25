const express = require("express");
const router = express.Router();
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { protect } = require("../middleware/auth");

// @route   POST /api/auth/register
// @desc    Register a new student, faculty, or admin
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, department, year } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: ["student", "faculty", "admin"].includes(role) ? role : "student",
      department,
      year,
    });

    const token = generateToken(user._id, user.role);
    res.status(201).json({ user: user.toSafeObject(), token });
  } catch (err) {
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});

// @route   POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Learning streak (Module 2/8): increments once per calendar day, on
    // consecutive days only. Logging in again the same day doesn't double-count;
    // skipping a day resets the streak back to 1.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (user.lastActiveDate) {
      const last = new Date(user.lastActiveDate);
      last.setHours(0, 0, 0, 0);
      const dayDiff = Math.round((today - last) / (1000 * 60 * 60 * 24));

      if (dayDiff === 1) {
        user.learningStreak += 1;
      } else if (dayDiff > 1) {
        user.learningStreak = 1;
      }
      // dayDiff === 0 (already logged in today) → leave streak unchanged
    } else {
      user.learningStreak = 1; // first ever login
    }
    user.lastActiveDate = today;
    await user.save();

    const token = generateToken(user._id, user.role);
    res.json({ user: user.toSafeObject(), token });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// @route   GET /api/auth/me
router.get("/me", protect, async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
