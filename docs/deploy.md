# Deploying TagTeam 24/7 (Railway — Recommended)

TagTeam ships with a multi-stage `Dockerfile` that builds the **React frontend** and serves both the UI and **PHP 8.2 REST API** from a single HTTPS domain, with automatic MySQL schema initialization on startup.

## Free Forever Deployment: Render + Aiven MySQL

1. **Create a Free MySQL Database on Aiven**
   - Sign up at [aiven.io](https://aiven.io) (no credit card required for the Free tier).
   - Click **Create Service** -> **MySQL** -> choose the **Free** plan -> click **Create**.
   - Once running, copy the **Service URI** (looks like `mysql://avnadmin:...@...aivencloud.com:.../defaultdb?ssl-mode=REQUIRED`).

2. **Push Latest Changes to GitHub**
   ```powershell
   git add .
   git commit -m "Add Render and Aiven SSL support"
   git push
   ```

3. **Deploy on Render (Free)**
   - Sign in at [render.com](https://render.com) with GitHub.
   - Click **New +** -> **Web Service** -> pick `SamuelOpong07/TagTeam`.
   - Runtime: **Docker**, Instance Type: **Free**.
   - Under **Environment Variables**, add:
     - Key: `MYSQL_URL`
     - Value: *(paste your Aiven Service URI)*
   - Click **Deploy Web Service**.

4. **Share Your Link**
   - Once Render finishes building, open your `https://tagteam-xxxx.onrender.com` URL and share it!

---

## Alternative: 4-Step Deployment on Railway

1. **Push to GitHub**
   Create a new repository on GitHub (e.g., `tagteam`), then run from your `TagTeam` folder:
   ```powershell
   git add .
   git commit -m "Initial TagTeam release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/tagteam.git
   git push -u origin main
   ```

2. **Create a Railway Project**
   - Go to [railway.com](https://railway.com) and sign in with GitHub.
   - Click **New Project** -> **Deploy from GitHub Repo** -> select `tagteam`.
   - Railway automatically detects `Dockerfile` and builds the app.

3. **Add a Managed MySQL Database**
   - Inside the same Railway project, click **+ New** -> **Database** -> **Add MySQL**.
   - Open your **TagTeam** web service -> **Variables** -> add:
     - `MYSQL_URL` = `${{MySQL.MYSQL_URL}}`
   - Redeploy once so `database/setup.php` creates all tables and seeds the initial project automatically.

4. **Generate Your Public Link**
   - Open your **TagTeam** web service -> **Settings** -> **Networking** -> **Generate Domain**.
   - Share that `https://...up.railway.app` link with your brother!

## Default Demo Logins (Change after first login)
- **Project Lead:** `samuel@tagteam.local` / `password123`
- **Team Member:** `marcus@tagteam.local` / `password123`
- **Client:** `client@oakridge.local` / `password123`
