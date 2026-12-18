# TagTeam

End-to-end project visibility, team task division, daily-report–driven timeline tracking, and client portal.

## Folder Structure

```text
TagTeam/
├── public/                 # Web root (served by local PHP dev server)
│   ├── index.html          # Master Project Dashboard (progress, timeline, critical path)
│   ├── scope.html          # Scope of Work & document uploads
│   ├── team.html           # Team & Task Division (project-wide vs per-member duties)
│   ├── reports.html        # Daily Reports (updates timelines & flags blockers)
│   ├── client.html         # Client Portal (progress view, Q&A, feedback)
│   └── assets/
│       ├── css/style.css   # Shared styles & layout
│       └── js/app.js       # Client-side interactivity (Phase 2)
├── src/                    # Server-side PHP logic & classes (Phase 3+)
├── database/               # MySQL schemas & seed files (Phase 4+)
└── docs/
    └── architecture.md     # Core entities, roles, and page map
```

## Run Locally

1. Start **MySQL** in AMPPS, then initialize the database once:

```powershell
php database/setup.php
```

2. Start the PHP + MySQL API server (port `8000`):

```powershell
php -S localhost:8000 -t public
```

3. *(Optional)* Start the FastAPI Critical-Path Analyzer (port `8001`):

```powershell
cd services/analyzer
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

4. Start the React frontend (port `5173`):

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` for the React SPA (or `http://localhost:8000` for the classic PHP/HTML frontend).

## 24-Lesson Progress Tracker

- [x] 1. Intro Dynamic Web Content
- [x] 2. Development Server + Basic HTML
- [x] 3. HTML - Emphasis, Lists, Structure
- [x] 4. HTML - Links, Table, Images
- [x] 5. HTML - Forms
- [x] 6. CSS Intro
- [x] 7. CSS Box Model
- [x] 8. JS Exploring JavaScript
- [x] 9. JS Expressions and Control Flow
- [x] 10. JS Functions, Objects and Arrays
- [x] 11. JS Asynchronous Communication
- [x] 12. PHP: Introduction
- [x] 13. PHP: Expressions and Control Flow
- [x] 14. PHP: Functions and Objects
- [x] 15. PHP: Arrays
- [x] 16. PHP: Practical
- [x] 17. MySQL: Intro
- [x] 18. MySQL and PHP
- [x] 19. Cookies, Sessions and Auth
- [x] 20. Architectures and REST
- [x] 21. Web Security
- [x] 22. Backend Frameworks (Laravel & FastAPI)
- [x] 23. Frontend Frameworks (React)
- [x] 24. Continuous Integration and Deployment
