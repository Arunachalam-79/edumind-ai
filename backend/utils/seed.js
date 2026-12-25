/**
 * Database Seed Script
 * ---------------------
 * Wipes the existing collections and populates the database with realistic
 * sample data so you can explore the app immediately without registering
 * accounts by hand.
 *
 * Usage:
 *   cd backend
 *   npm run seed
 *
 * WARNING: this DELETES all existing data in the collections below.
 * Only run it against a dev database.
 */

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");

const User = require("../models/User");
const Course = require("../models/Course");
const Material = require("../models/Material");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Assignment = require("../models/Assignment");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const AIRecommendation = require("../models/AIRecommendation");
const Notification = require("../models/Notification");
const Announcement = require("../models/Announcement");
const Certificate = require("../models/Certificate");
const aiService = require("../services/aiService");
const { generateCertificatePDF } = require("../services/certificateService");

const PASSWORD = "Password@123"; // same password for every seeded account, for convenience

async function seed() {
  await connectDB();
  console.log("Connected. Wiping existing collections...");

  await Promise.all([
    User.deleteMany({}),
    Course.deleteMany({}),
    Material.deleteMany({}),
    Quiz.deleteMany({}),
    QuizResult.deleteMany({}),
    Assignment.deleteMany({}),
    AssignmentSubmission.deleteMany({}),
    AIRecommendation.deleteMany({}),
    Notification.deleteMany({}),
    Announcement.deleteMany({}),
    Certificate.deleteMany({}),
  ]);

  // ---------------------------------------------------------------------
  // 1. Users
  // ---------------------------------------------------------------------
  console.log("Creating users...");

  const admin = await User.create({
    name: "Admin User",
    email: "admin@edumind.ai",
    password: PASSWORD,
    role: "admin",
    department: "Administration",
  });

  const facultyCloud = await User.create({
    name: "Dr. Anita Sharma",
    email: "anita.sharma@edumind.ai",
    password: PASSWORD,
    role: "faculty",
    department: "Computer Science",
  });

  const facultyPython = await User.create({
    name: "Prof. Ravi Iyer",
    email: "ravi.iyer@edumind.ai",
    password: PASSWORD,
    role: "faculty",
    department: "Computer Science",
  });

  // NOTE: using create() in a loop (not insertMany) — insertMany() skips
  // Mongoose's pre("save") hook, which is what hashes the password. Using
  // insertMany here would silently store plain-text passwords and break login.
  const studentSeedData = [
    { name: "Aarav Mehta", email: "aarav@edumind.ai", year: "3rd Year" },
    { name: "Diya Kapoor", email: "diya@edumind.ai", year: "2nd Year" },
    { name: "Kabir Nair", email: "kabir@edumind.ai", year: "3rd Year" },
    { name: "Meera Pillai", email: "meera@edumind.ai", year: "1st Year" },
    { name: "Rohan Das", email: "rohan@edumind.ai", year: "2nd Year" },
  ];

  const students = [];
  for (const s of studentSeedData) {
    const student = await User.create({
      ...s,
      password: PASSWORD,
      role: "student",
      department: "Computer Science",
    });
    students.push(student);
  }

  // ---------------------------------------------------------------------
  // 2. Courses
  // ---------------------------------------------------------------------
  console.log("Creating courses...");

  const courseData = [
    {
      title: "Cloud Computing",
      description: "Fundamentals of cloud architecture, virtualization, and deployment models.",
      faculty: facultyCloud._id,
      tags: ["Cloud"],
    },
    {
      title: "Database Management Systems",
      description: "Relational design, normalization, SQL, and transactions.",
      faculty: facultyCloud._id,
      tags: ["DBMS"],
    },
    {
      title: "Python Programming",
      description: "Core Python syntax, data structures, and scripting.",
      faculty: facultyPython._id,
      tags: ["Python"],
    },
    {
      title: "Machine Learning",
      description: "Supervised/unsupervised learning, model evaluation, and applied ML.",
      faculty: facultyPython._id,
      tags: ["Machine Learning"],
    },
  ];

  const courses = await Course.insertMany(courseData);
  const [cloudCourse, dbmsCourse, pythonCourse, mlCourse] = courses;

  // Enroll all students in all courses, and update faculty/student references
  for (const course of courses) {
    course.students = students.map((s) => s._id);
    await course.save();
  }
  await User.findByIdAndUpdate(facultyCloud._id, {
    coursesCreated: [cloudCourse._id, dbmsCourse._id],
  });
  await User.findByIdAndUpdate(facultyPython._id, {
    coursesCreated: [pythonCourse._id, mlCourse._id],
  });
  await User.updateMany(
    { _id: { $in: students.map((s) => s._id) } },
    { $set: { enrolledCourses: courses.map((c) => c._id) } }
  );

  // ---------------------------------------------------------------------
  // 3. Materials (real sample PDFs, shipped in backend/uploads/)
  // ---------------------------------------------------------------------
  console.log("Creating study materials...");

  await Material.insertMany([
    {
      course: cloudCourse._id,
      title: "Introduction to Virtualization.pdf",
      fileUrl: "/uploads/sample-virtualization.pdf",
      fileType: "pdf",
      uploadedBy: facultyCloud._id,
      aiSummary: "[SEED] Placeholder summary — virtualization abstracts physical hardware into virtual machines.",
    },
    {
      course: dbmsCourse._id,
      title: "Normalization Basics.pdf",
      fileUrl: "/uploads/sample-normalization.pdf",
      fileType: "pdf",
      uploadedBy: facultyCloud._id,
    },
    {
      course: pythonCourse._id,
      title: "Python Data Structures.pdf",
      fileUrl: "/uploads/sample-python-datastructures.pdf",
      fileType: "pdf",
      uploadedBy: facultyPython._id,
    },
    {
      course: mlCourse._id,
      title: "Introduction to Machine Learning.pdf",
      fileUrl: "/uploads/sample-ml-intro.pdf",
      fileType: "pdf",
      uploadedBy: facultyPython._id,
    },
  ]);

  // ---------------------------------------------------------------------
  // 4. Quizzes (AI-generated via Gemini)
  // ---------------------------------------------------------------------
  console.log("Creating quizzes...");

  // Small delay between calls (not just retries within a call) — spreads out
  // the burst of 3 back-to-back Gemini requests, which helps avoid tripping
  // overload errors on Google's side.
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const cloudQuestions = await aiService.generateQuiz("Cloud Computing", {
    mcq: 4,
    trueFalse: 2,
    fillBlank: 2,
    long: 0,
  });
  const cloudQuiz = await Quiz.create({
    course: cloudCourse._id,
    title: "Cloud Computing - AI Generated Quiz",
    generatedByAI: true,
    questions: cloudQuestions,
    createdBy: facultyCloud._id,
  });

  await sleep(2000);

  const dbmsQuestions = await aiService.generateQuiz("DBMS", {
    mcq: 4,
    trueFalse: 2,
    fillBlank: 2,
    long: 0,
  });
  const dbmsQuiz = await Quiz.create({
    course: dbmsCourse._id,
    title: "DBMS - AI Generated Quiz",
    generatedByAI: true,
    questions: dbmsQuestions,
    createdBy: facultyCloud._id,
  });

  await sleep(2000);

  const pythonQuestions = await aiService.generateQuiz("Python", {
    mcq: 4,
    trueFalse: 2,
    fillBlank: 2,
    long: 0,
  });
  const pythonQuiz = await Quiz.create({
    course: pythonCourse._id,
    title: "Python - AI Generated Quiz",
    generatedByAI: true,
    questions: pythonQuestions,
    createdBy: facultyPython._id,
  });

  // ---------------------------------------------------------------------
  // 5. Quiz results (so dashboards/charts have real data to show)
  // ---------------------------------------------------------------------
  console.log("Creating quiz results...");

  // Give the first student (Aarav) a realistic performance spread:
  // strong in Python, weak in Cloud/DBMS — mirrors the example in the spec doc.
  const gradeQuiz = async (quiz, student, correctFraction) => {
    const gradableQuestions = quiz.questions.filter((q) => q.type !== "long");
    const topicScores = {};
    const answers = gradableQuestions.map((q, idx) => {
      const isCorrect = idx / gradableQuestions.length < correctFraction;
      if (!topicScores[q.topic]) topicScores[q.topic] = { correct: 0, total: 0 };
      topicScores[q.topic].total += 1;
      if (isCorrect) topicScores[q.topic].correct += 1;
      return {
        question: q._id,
        givenAnswer: isCorrect ? q.correctAnswer : "wrong-answer",
        isCorrect,
        topic: q.topic,
      };
    });

    const correctCount = answers.filter((a) => a.isCorrect).length;
    const score = Math.round((correctCount / gradableQuestions.length) * 100);

    const topicPercentages = {};
    Object.entries(topicScores).forEach(([topic, { correct, total }]) => {
      topicPercentages[topic] = Math.round((correct / total) * 100);
    });
    const { weakTopics, strongTopics, recommendedTopics } = aiService.computeRecommendations(topicPercentages);

    await QuizResult.create({
      student: student._id,
      quiz: quiz._id,
      course: quiz.course,
      answers,
      score,
      totalQuestions: gradableQuestions.length,
      correctCount,
      weakTopics,
      strongTopics,
      timeTakenSeconds: 300 + Math.floor(Math.random() * 300),
    });

    return { weakTopics, strongTopics, recommendedTopics };
  };

  await gradeQuiz(pythonQuiz, students[0], 0.95); // Aarav: 95% Python
  await gradeQuiz(cloudQuiz, students[0], 0.45); // Aarav: 45% Cloud
  const aaravRec = await gradeQuiz(dbmsQuiz, students[0], 0.38); // Aarav: 38% DBMS

  await AIRecommendation.create({
    student: students[0]._id,
    weakTopics: aaravRec.weakTopics,
    strongTopics: aaravRec.strongTopics,
    recommendedTopics: aaravRec.recommendedTopics,
  });

  // A couple more students with random-ish scores for variety
  await gradeQuiz(pythonQuiz, students[1], 0.7);
  await gradeQuiz(cloudQuiz, students[1], 0.6);
  await gradeQuiz(dbmsQuiz, students[2], 0.8);

  // ---------------------------------------------------------------------
  // 6. Assignments + one submission
  // ---------------------------------------------------------------------
  console.log("Creating assignments...");

  const assignment = await Assignment.create({
    course: pythonCourse._id,
    title: "Assignment 1: Data Structures in Python",
    description: "Implement a stack and queue using Python lists.",
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
    createdBy: facultyPython._id,
  });

  await AssignmentSubmission.create({
    assignment: assignment._id,
    student: students[0]._id,
    fileUrl: "/uploads/sample-python-datastructures.pdf",
    status: "submitted",
  });

  // ---------------------------------------------------------------------
  // 7. Announcements + Notifications (Module 12) + a real earned Certificate (Module 11)
  // ---------------------------------------------------------------------
  console.log("Creating announcements, notifications, and a sample certificate...");

  await Announcement.create({
    course: pythonCourse._id,
    postedBy: facultyPython._id,
    title: "Welcome to Python Programming!",
    message: "Office hours are Tuesdays 3-4pm. Please review the Data Structures material before our next quiz.",
  });

  await Notification.create({
    user: students[0]._id,
    type: "assignment_reminder",
    title: `New assignment: ${assignment.title}`,
    message: `Due ${assignment.dueDate.toLocaleDateString()}`,
    course: pythonCourse._id,
  });

  // Aarav scored 95% on the Python quiz — realistically he'd have earned a
  // certificate already, so generate one for real (uses local fallback
  // storage automatically if Supabase isn't configured yet).
  try {
    const certFileUrl = await generateCertificatePDF({
      studentName: students[0].name,
      title: `${pythonCourse.title} — ${pythonQuiz.title}`,
      subtitle: "Score achieved: 95%",
      dateStr: new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    });

    await Certificate.create({
      student: students[0]._id,
      course: pythonCourse._id,
      type: "quiz_completion",
      title: `${pythonCourse.title} — ${pythonQuiz.title}`,
      quiz: pythonQuiz._id,
      score: 95,
      fileUrl: certFileUrl,
    });

    await Notification.create({
      user: students[0]._id,
      type: "certificate_earned",
      title: "You're eligible for a certificate! 🎓",
      message: `You scored 95% on "${pythonQuiz.title}" — check your certificates page.`,
      course: pythonCourse._id,
    });
  } catch (err) {
    console.warn("Skipped sample certificate generation:", err.message);
  }

  // ---------------------------------------------------------------------
  console.log("\nSeed complete!\n");
  console.log("Sample login credentials (all use the same password):");
  console.log(`  Password for every account: ${PASSWORD}\n`);
  console.log(`  Admin:    admin@edumind.ai`);
  console.log(`  Faculty:  anita.sharma@edumind.ai  (Cloud Computing, DBMS)`);
  console.log(`  Faculty:  ravi.iyer@edumind.ai      (Python, Machine Learning)`);
  console.log(`  Student:  aarav@edumind.ai          (has quiz history — good for demoing dashboards)`);
  console.log(`  Student:  diya@edumind.ai`);
  console.log(`  Student:  kabir@edumind.ai`);
  console.log(`  Student:  meera@edumind.ai`);
  console.log(`  Student:  rohan@edumind.ai\n`);

  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
