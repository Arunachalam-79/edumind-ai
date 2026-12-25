# Deploying EduMind AI — Complete Guide

This gets your project from `localhost` to a real, public URL. Five accounts are involved — all have free tiers sufficient for this project. You'll do the account creation and clicking; this guide tells you exactly what to click.

**Order matters** — set these up in this sequence, since later steps need values from earlier ones.

---

## 1. MongoDB Atlas (cloud database)

Your local MongoDB only exists on your laptop — a deployed app needs a database it can reach over the internet.

1. Go to [mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register) and create a free account.
2. Create a new project, then **Build a Database** → choose the **M0 Free** tier → pick any region close to you → Create.
3. **Database Access** (left sidebar) → Add New Database User → set a username/password (save these — you'll need them in the connection string). Choose "Password" authentication.
4. **Network Access** (left sidebar) → Add IP Address → **Allow Access From Anywhere** (`0.0.0.0/0`). This is required since Render's servers don't have a fixed IP.
5. Go back to **Database** → click **Connect** on your cluster → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<username>` and `<password>` with what you set in step 3, and add `/edumind_ai` before the `?` so it points at the right database name:
   ```
   mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/edumind_ai?retryWrites=true&w=majority
   ```
   **Save this full string** — it's your production `MONGO_URI`.

---

## 2. Supabase (cloud file storage)

1. Go to [supabase.com](https://supabase.com) → sign up → **New Project**.
2. Set a project name and database password (this password is separate from your app — Supabase uses Postgres internally, but you're only using its Storage feature here, not its database).
3. Once the project finishes provisioning, go to **Storage** (left sidebar) → **New Bucket**.
   - Name it exactly: `edumind-files`
   - Toggle **Public bucket** to ON (required — this is what makes uploaded file URLs directly downloadable without extra auth)
   - Create.
4. Go to **Project Settings** (gear icon) → **API**.
   - Copy the **Project URL** → this is `SUPABASE_URL`
   - Copy the **service_role** key (⚠️ NOT the "anon public" key — you need service_role for server-side uploads) → this is `SUPABASE_SERVICE_KEY`

---

## 3. Resend (real email)

1. Go to [resend.com](https://resend.com) → sign up.
2. **API Keys** (left sidebar) → **Create API Key** → give it a name → copy the key. This is `RESEND_API_KEY`.
3. No domain verification needed — emails will send from `onboarding@resend.dev` by default, which works immediately for any recipient.

---

## 4. Google AI Studio (Gemini API key) — skip if you already have one

1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → Create API key. This is `AI_API_KEY`; set `AI_PROVIDER=gemini`.

---

## 5. Push your code to GitHub

Render deploys directly from a GitHub repo.

```bash
cd edumind-ai
git init
git add .
git commit -m "EduMind AI - ready for deployment"
```

Create a new empty repository on [github.com/new](https://github.com/new) (don't initialize it with a README), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/edumind-ai.git
git branch -M main
git push -u origin main
```

The `.gitignore` already included in this project keeps `.env` and `node_modules` out of the repo — your secrets never get committed.

---

## 6. Render (hosting)

1. Go to [render.com](https://render.com) → sign up (you can sign up with your GitHub account, which makes the next step easier).
2. **New** → **Web Service** → connect your GitHub repo (`edumind-ai`).
3. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Scroll to **Environment Variables** → add each of these (values from steps 1-4 above):

   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string |
   | `JWT_SECRET` | any long random string (generate one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `AI_PROVIDER` | `gemini` |
   | `AI_API_KEY` | your Gemini key |
   | `SUPABASE_URL` | your Supabase project URL |
   | `SUPABASE_SERVICE_KEY` | your Supabase service_role key |
   | `SUPABASE_BUCKET` | `edumind-files` |
   | `RESEND_API_KEY` | your Resend key |
   | `EMAIL_FROM` | `EduMind AI <onboarding@resend.dev>` |
   | `NODE_ENV` | `production` |

   (`PORT` doesn't need to be set — Render provides it automatically, and `server.js` already reads `process.env.PORT`.)

5. Click **Create Web Service**. Render will install dependencies and start your app — watch the build logs. Once it says your app is live, you'll get a URL like:
   ```
   https://edumind-ai.onrender.com
   ```

---

## 7. Seed the production database

Your Atlas database starts empty. To populate it with sample accounts/courses, run the seed script **locally, pointed at production**:

```bash
cd backend
# Temporarily set MONGO_URI in your local .env to the Atlas connection string
npm run seed
# Then switch your local .env back to your local MongoDB URI if you still want to develop locally
```

⚠️ Only do this once — running it again wipes and recreates all users, including any real accounts people have registered on the live site.

---

## 8. Verify it's live

Visit your Render URL, log in with `aarav@edumind.ai` / `Password@123`, and confirm:
- Dashboard loads with real data
- A course material PDF opens (now served from Supabase, not local disk)
- The AI Doubt Solver returns a real Gemini response
- Posting a faculty announcement actually sends an email (check the recipient's inbox, or Resend's dashboard logs if testing with your own email)

---

## Notes on the free tiers

- **Render free tier**: the app "spins down" after 15 minutes of inactivity and takes ~30-60 seconds to wake back up on the next request. Fine for a portfolio project; not for anything needing instant availability.
- **MongoDB Atlas M0**: 512MB storage — plenty for this project's scale.
- **Resend free tier**: 100 emails/day, 3,000/month.
- **Gemini free tier**: subject to the daily quota limits discussed earlier in this project — real usage at scale would need billing enabled.
