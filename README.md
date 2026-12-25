# EduMind AI — AI-Powered Personalized Learning Portal

A full-stack starter build: Node.js/Express/MongoDB backend + a Bootstrap/vanilla-JS frontend, covering the core modules from the project spec (auth, dashboards, courses, materials, quizzes, assignments, AI features, recommendations).

## What's implemented

- **Auth**: register/login for student, faculty, admin roles (JWT-based)
- **Dashboards**: role-specific stats for each of the 3 roles
- **Course management**: faculty create/edit/delete courses, students enroll
- **Study materials**: faculty upload files to cloud storage (Supabase), students view/download
- **AI Notes Summarizer**: real Gemini calls, with automatic stub fallback if unconfigured (Module 5)
- **AI Quiz Generator**: real Gemini-generated questions, plus on-demand "fresh quiz" regeneration (Module 6)
- **Quiz attempts**: server-side scoring, per-question right/wrong breakdown, weak/strong topic detection
- **Quiz History**: every attempt permanently viewable, not just the last 10
- **Personalized recommendations**: rule-based, computed from real quiz topic scores (Module 7)
- **AI Doubt Solver**: real Gemini Q&A, with stub fallback (Module 10)
- **Assignments**: faculty create + upload, students submit, faculty grade
- **Certificates**: auto-generated PDF certificates for quiz/course completion (70%+ score), stored in cloud storage (Module 11)
- **Notifications + real email**: in-app notification bell + actual emails via Resend for new assignments, announcements, and certificate eligibility (Module 12)
- **Leaderboard**: top learners ranked by average quiz score (Module 13)
- **Learning streak**: real consecutive-day login tracking (previously a dead field)
- **Course announcements**: faculty can post to enrolled students (notifies in-app + email)
- **Performance charts**: Chart.js line chart of recent quiz scores
- **UI**: sidebar app-shell layout, dark/light theme (persists across pages), 3D login hero with role-based portal switcher

## Cloud services this project integrates with

| Service | Used for | Free tier? |
|---|---|---|
| MongoDB Atlas | Database | Yes (M0) |
| Supabase Storage | File uploads (materials, assignments, certificates) | Yes |
| Resend | Real email notifications | Yes (100/day) |
| Google Gemini | AI summarizer, quiz generator, doubt solver | Yes (rate-limited) |
| Render | Hosting / deployment | Yes |

See **DEPLOYMENT.md** for the complete step-by-step setup and deployment guide.

## Not yet built (from the original spec)

Faculty/admin analytics beyond the existing dashboards, multi-language support, parent dashboard, AI voice tutor, and OCR for handwritten notes — these were listed as "Future Enhancements" in the original spec rather than core modules, and are reasonable next steps beyond this build.

## Project structure

```
edumind-ai/
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── middleware/           # auth (JWT), file upload (multer)
│   ├── models/               # Mongoose schemas (User, Course, Quiz, etc.)
│   ├── routes/                # Express routes per feature
│   ├── services/aiService.js # ALL AI calls — stubbed, swap here later
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── index.html             # login/register
    ├── student-dashboard.html
    ├── faculty-dashboard.html
    ├── admin-dashboard.html
    ├── courses.html
    ├── course-detail.html
    ├── quiz-attempt.html
    ├── css/style.css
    └── js/                    # api.js (fetch wrapper) + one file per page
```

## How to run it locally

### 1. Install MongoDB
Install MongoDB Community Edition locally, or use a free MongoDB Atlas cluster and grab its connection string.

### 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI (and JWT_SECRET to any random string)
# Supabase, Resend, and Gemini keys are all optional for local dev — leave
# them blank and the app automatically falls back to local disk storage,
# console-logged emails, and stub AI data respectively.
npm run dev      # requires nodemon (npm install already gets it as a devDependency)
# or: npm start
```
The server runs on **http://localhost:5000** by default, and **also serves the frontend** — so you don't need a separate frontend server.

### 3. Open the app
Visit **http://localhost:5000** in your browser. Register three accounts (one student, one faculty, one admin) to try all three dashboards.

### 4. Try the flow
1. Register as **faculty** → create a course
2. Register as **student** → browse courses → enroll
3. Back as faculty → open the course → upload a material, generate an AI quiz
4. As student → open the course → attempt the quiz → see instant score + weak/strong topics on your dashboard
5. As admin → see platform-wide stats

## Notes on file uploads
Uploaded files (materials, assignments) are stored in `backend/uploads/` and served at `/uploads/<filename>`. This is fine for local dev; for production you'd swap this for cloud storage (e.g. Zoho Catalyst File Store, S3, etc.) — the only file that would need to change is `backend/middleware/upload.js`.
