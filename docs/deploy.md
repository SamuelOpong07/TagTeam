# Deploying TagTeam 24/7 (Railway — Recommended)

TagTeam ships with a multi-stage `Dockerfile` that builds the **React frontend** and serves both the UI and **PHP 8.2 REST API** from a single HTTPS domain, with automatic MySQL schema initialization on startup.

## 4-Step Deployment on Railway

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
