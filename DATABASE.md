# EduMind AI — Database Schema

This app uses **MongoDB** with **Mongoose** (see `backend/models/`). There's no separate schema file to run — Mongoose creates collections automatically the first time a document is inserted. This doc is a reference for how the collections relate to each other.

Database name: whatever you set in `MONGO_URI` (default: `edumind_ai`).

## Collections & relationships

```
User (students, faculty, admins — one collection, discriminated by "role")
 ├─ enrolledCourses[]  ──────┐
 ├─ coursesCreated[]   ──────┤
 │                           ▼
 │                        Course
 │                         ├─ faculty        → User
 │                         └─ students[]     → User
 │
 ├── Material            → course: Course, uploadedBy: User
 ├── Quiz                → course: Course, createdBy: User
 │    └─ questions[]      (embedded subdocuments, not a separate collection)
 ├── QuizResult          → student: User, quiz: Quiz, course: Course
 ├── Assignment          → course: Course, createdBy: User
 ├── AssignmentSubmission → assignment: Assignment, student: User
 └── AIRecommendation     → student: User
```

## Collection reference

### `users`
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | required, unique, lowercase |
| password | String | required, bcrypt-hashed before save |
| role | String | `student` \| `faculty` \| `admin` |
| department | String | |
| year | String | students only, e.g. "3rd Year" |
| photoUrl | String | |
| skills | [String] | |
| enrolledCourses | [ObjectId → Course] | students only |
| achievements | [String] | |
| learningStreak | Number | default 0 |
| coursesCreated | [ObjectId → Course] | faculty only |

### `courses`
| Field | Type | Notes |
|---|---|---|
| title | String | required |
| description | String | |
| faculty | ObjectId → User | required, the owning faculty member |
| students | [ObjectId → User] | enrolled students |
| tags | [String] | e.g. `["Cloud"]`, used loosely — quiz `topic` fields are the real signal for weak/strong topic analysis |

### `materials`
| Field | Type | Notes |
|---|---|---|
| course | ObjectId → Course | required |
| title | String | required |
| fileUrl | String | required, e.g. `/uploads/169...-notes.pdf` |
| fileType | String | pdf / ppt / doc / image / video |
| uploadedBy | ObjectId → User | |
| aiSummary | String | cached output of the AI summarizer |

### `quizzes`
| Field | Type | Notes |
|---|---|---|
| course | ObjectId → Course | required |
| title | String | required |
| generatedByAI | Boolean | |
| questions | [Question subdocument] | embedded, see below |
| createdBy | ObjectId → User | |

**Question subdocument** (embedded in `quizzes.questions[]`, has its own `_id`):
| Field | Type | Notes |
|---|---|---|
| type | String | `mcq` \| `true_false` \| `fill_blank` \| `long` |
| question | String | |
| options | [String] | used for mcq/true_false |
| correctAnswer | String | |
| topic | String | drives weak/strong topic computation |
| explanation | String | |

### `quizresults`
| Field | Type | Notes |
|---|---|---|
| student | ObjectId → User | required |
| quiz | ObjectId → Quiz | required |
| course | ObjectId → Course | required |
| answers | [Answer subdocument] | `{ question, givenAnswer, isCorrect, topic }` |
| score | Number | percentage, 0–100 |
| totalQuestions | Number | gradable questions only (excludes `long` type) |
| correctCount | Number | |
| weakTopics | [String] | topics scored < 60% |
| strongTopics | [String] | topics scored ≥ 80% |
| timeTakenSeconds | Number | |

### `assignments`
| Field | Type | Notes |
|---|---|---|
| course | ObjectId → Course | required |
| title | String | required |
| description | String | |
| dueDate | Date | required |
| fileUrl | String | optional faculty attachment |
| createdBy | ObjectId → User | |

### `assignmentsubmissions`
| Field | Type | Notes |
|---|---|---|
| assignment | ObjectId → Assignment | required |
| student | ObjectId → User | required |
| fileUrl | String | required |
| submittedAt | Date | default now |
| marks | Number | null until graded |
| feedback | String | |
| status | String | `submitted` \| `evaluated` |

### `airecommendations`
| Field | Type | Notes |
|---|---|---|
| student | ObjectId → User | required |
| weakTopics | [String] | |
| strongTopics | [String] | |
| recommendedTopics | [String] | what the student should study next |
| generatedAt | Date | |

A new `AIRecommendation` document is created after every quiz attempt (see `routes/quizRoutes.js`) — the dashboard always reads the **most recent** one via `.sort({ createdAt: -1 })`.

## Indexes worth adding once you have real traffic

Mongoose auto-creates a unique index on `users.email`. For anything beyond a class project, also consider:

```js
courseSchema.index({ faculty: 1 });
quizResultSchema.index({ student: 1, createdAt: -1 });
materialSchema.index({ course: 1 });
```

## Populating the database

Two options:

1. **Use the app** — register accounts through the UI and click around (slow, but exercises every route).
2. **Run the seed script** — populates realistic sample data in one command:
   ```bash
   cd backend
   npm run seed
   ```
   This wipes and repopulates all collections with 1 admin, 2 faculty, 5 students, 4 courses, materials, 3 AI-generated quizzes, graded quiz results (so dashboards/charts have real data), an assignment, and a submission. It prints login credentials at the end — every seeded account uses the password `Password@123`.

   ⚠️ This **deletes existing data** in your database — only run it against a dev/test database, not production.
