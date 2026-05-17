# How to Run EnergyIQ — Complete Step by Step

## The #1 Reason Registration Fails

> **PostgreSQL is not running or the database does not exist.**
> The code is correct. This is always a database setup problem.

---

## Step 1 — Install PostgreSQL (if not installed)

Download from: https://www.postgresql.org/download/windows/

During installation:
- Set password for "postgres" user as: `Hari@123` (your password)
- Keep port as: `5432`
- Keep everything else default

After installation, PostgreSQL runs as a Windows Service automatically.

---

## Step 2 — Create the database

Open **pgAdmin 4** (installed with PostgreSQL):
1. Expand Servers → PostgreSQL → right-click **Databases**
2. Click **Create → Database**
3. Name it exactly: `energy_optimizer`
4. Click **Save**

OR use the command line:
```
psql -U postgres -W
```
Type your password `Hari@123` when asked, then run:
```sql
CREATE DATABASE energy_optimizer;
\q
```

---

## Step 3 — Verify your .env file

Open `energyiq/backend/.env` — it must contain exactly this:

```
DATABASE_URL=postgresql://postgres:Hari%40123@localhost:5432/energy_optimizer
JWT_SECRET=9125279bef4aec3753c502d5b4d10599495ae85a92344614c77a0fb4ff7489e7
GEMINI_API_KEY=AIzaSyCpAmPXY3tmQQO5UkY-dwcVNXcnStguBGE
GROQ_API_KEY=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
```

Note: `Hari@123` becomes `Hari%40123` in the URL (@ is encoded as %40). This is already correct.

---

## Step 4 — Set up the backend

Open **Command Prompt** (search cmd in Windows):

```cmd
cd energyiq\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Wait for all packages to install (2-3 minutes).

### Verify setup (IMPORTANT — run this before starting):
```cmd
python check_and_fix.py
```

You should see all green OKs. If PostgreSQL shows ERROR, fix Step 2 first.

---

## Step 5 — Start the backend

In the same Command Prompt window (with venv active):
```cmd
uvicorn app.main:app --reload --port 8000
```

**You must see this:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Application startup complete.
```

If you see a database error here — PostgreSQL is not running. Start it from Services.

---

## Step 6 — Start the frontend

Open a **second Command Prompt** (keep first one running):

```cmd
cd energyiq\frontend
npm install
npm run dev
```

**You must see this:**
```
  VITE v5.x.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

---

## Step 7 — Open the app

Go to your browser: **http://localhost:5173**

You should see the EnergyIQ login page.

---

## How to verify everything works

Open these URLs in your browser:

| URL | What you should see |
|-----|---------------------|
| http://localhost:8000/health | `{"status":"ok"}` |
| http://localhost:8000/docs | Interactive API documentation |
| http://localhost:5173 | EnergyIQ login page |

---

## Troubleshooting — What each error means

### "Registration failed"
**Cause:** PostgreSQL is not running or database doesn't exist.
**Fix:** 
1. Open Windows Services (search "Services" in Start menu)
2. Find "postgresql-x64-15" (or similar)
3. Right-click → Start
4. Then make sure you created the database: `CREATE DATABASE energy_optimizer;`

### "Connection refused" in backend terminal
**Cause:** PostgreSQL service stopped.
**Fix:** Start PostgreSQL from Windows Services.

### "Module not found" errors
**Cause:** Packages not installed.
**Fix:** Run `pip install -r requirements.txt` again with venv activated.

### Frontend shows blank page
**Cause:** Backend not running.
**Fix:** Make sure Step 5 is running in another terminal.

### "CORS error" in browser console
**Cause:** Frontend port is different from what backend allows.
**Fix:** Make sure frontend runs on port 5173 (it does by default).

---

## Quick start (after first setup)

Every time you want to use the app, just run:

**Terminal 1:**
```cmd
cd energyiq\backend
venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

**Terminal 2:**
```cmd
cd energyiq\frontend
npm run dev
```

Then open http://localhost:5173
