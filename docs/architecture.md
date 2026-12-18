# TagTeam Architecture Blueprint

## User Roles
1. **Project Lead / Owner** — Creates projects, uploads Scope of Work docs, oversees master timeline, approves critical-path adjustments.
2. **Team Member** — Inputs own duties/tasks, views personal task queue, submits required daily reports.
3. **Client** — Views high-level progress (done vs. remaining), asks questions, and leaves feedback.

## Core Data Entities (Used across JS -> PHP -> MySQL -> Laravel)
- **Project**: `id`, `name`, `client_name`, `start_date`, `target_end_date`, `status`, `overall_progress`
- **ScopeDocument**: `id`, `project_id`, `title`, `file_path`, `summary`, `uploaded_at`
- **Phase / Milestone**: `id`, `project_id`, `title`, `order_index`, `due_date`, `status`
- **Task**: `id`, `project_id`, `phase_id`, `assignee_id`, `title`, `priority`, `is_critical`, `status`, `due_date`, `percent_complete`
- **DailyReport**: `id`, `task_id`, `user_id`, `report_date`, `work_done`, `blockers`, `hours_spent`, `new_percent_complete`, `timeline_impact_days`
- **ClientFeedback**: `id`, `project_id`, `author_id`, `message`, `reply`, `status`, `created_at`

## Core Views
| Route | Purpose |
| --- | --- |
| `/index.html` | Master Dashboard: start-to-finish progress, done vs. left, critical items |
| `/scope.html` | Scope of Work documentation upload & structured phase/deliverable list |
| `/team.html` | Team roster, project-wide task table, per-member duty split, add-task form |
| `/reports.html` | Daily Report submission form & live timeline impact feed |
| `/client.html` | Clean client-facing progress summary, milestone status, and Q&A/feedback |
