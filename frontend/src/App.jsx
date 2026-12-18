import React, { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "scope", label: "Scope of Work" },
  { id: "team", label: "Team & Tasks" },
  { id: "reports", label: "Daily Reports" },
  { id: "client", label: "Client Portal" },
  { id: "auth", label: "Account / Sign In" }
];

function badgeForTask(t) {
  if (t.progress >= 100) return <span className="badge badge-done">Completed</span>;
  if (t.priority === "Critical" || t.blocker) return <span className="badge badge-critical">Critical</span>;
  if (t.priority === "High") return <span className="badge badge-warning">At Risk</span>;
  if (t.progress > 0) return <span className="badge badge-progress">In Progress</span>;
  return <span className="badge">Not Started</span>;
}

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [user, setUser] = useState(null);
  const [state, setState] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [notice, setNotice] = useState({ text: "", isError: false });
  const [memberFilter, setMemberFilter] = useState("ALL");

  // Form states
  const [loginForm, setLoginForm] = useState({ email: "samuel@tagteam.local", password: "password123" });
  const [scopeForm, setScopeForm] = useState({ title: "", phase: "Phase 2", targetDate: "", notes: "" });
  const [taskForm, setTaskForm] = useState({ title: "", owner: "Samuel A.", phase: "Phase 2", priority: "Normal", dueDate: "2026-12-30" });
  const [reportForm, setReportForm] = useState({
    member: "Marcus O.",
    taskId: "",
    date: new Date().toISOString().slice(0, 10),
    progress: 85,
    impactDays: 0,
    workDone: "",
    blockers: ""
  });
  const [feedbackForm, setFeedbackForm] = useState({ topic: "", message: "" });

  const flash = (text, isError = false) => setNotice({ text, isError });

  const refreshAll = async () => {
    const [sessionUser, projectData] = await Promise.all([api.getSession(), api.getProject()]);
    setUser(sessionUser);
    setState(projectData);
    if (projectData.tasks.length && !reportForm.taskId) {
      setReportForm((prev) => ({ ...prev, taskId: String(projectData.tasks[0].id) }));
    }
    const ai = await api.analyzeProject(projectData);
    setAnalysis(ai);
  };

  useEffect(() => {
    refreshAll().catch((err) => flash(err.message, true));
  }, []);

  const metrics = useMemo(() => {
    if (!state) return null;
    const tasks = state.tasks;
    const completed = tasks.filter((t) => t.progress >= 100).length;
    const overallProgress = tasks.length
      ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
      : 0;
    const criticalTasks = tasks.filter((t) => t.progress < 100 && (t.priority === "Critical" || t.blocker));
    const slipDays = state.dailyReports.reduce((s, r) => s + (Number(r.impactDays) || 0), 0);
    const phaseStats = state.project.phases.map((p) => {
      const list = tasks.filter((t) => t.phase === p.id);
      const pct = list.length ? Math.round(list.reduce((s, t) => s + t.progress, 0) / list.length) : 0;
      return { ...p, progress: pct };
    });
    return { total: tasks.length, completed, remaining: tasks.length - completed, overallProgress, criticalTasks, slipDays, phaseStats };
  }, [state]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const u = await api.login(loginForm.email, loginForm.password);
      setUser(u);
      flash(`Signed in as ${u.name} (${u.access_role}).`);
      setTab(u.access_role === "client" ? "client" : "dashboard");
    } catch (err) {
      flash(err.message, true);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    flash("Signed out.");
    setTab("auth");
  };

  const handleScopeSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.addScopeDoc(scopeForm);
      setScopeForm({ title: "", phase: "Phase 2", targetDate: "", notes: "" });
      flash("Scope document saved.");
      await refreshAll();
    } catch (err) {
      flash(err.message, true);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.addTask(taskForm);
      setTaskForm({ ...taskForm, title: "" });
      flash("Task added to project.");
      await refreshAll();
    } catch (err) {
      flash(err.message, true);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.submitReport({ ...reportForm, taskId: Number(reportForm.taskId) });
      setReportForm({ ...reportForm, workDone: "", blockers: "", impactDays: 0 });
      flash("Daily report logged and timeline updated.");
      await refreshAll();
    } catch (err) {
      flash(err.message, true);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.addFeedback(feedbackForm);
      setFeedbackForm({ topic: "", message: "" });
      flash("Feedback sent to the team.");
      await refreshAll();
    } catch (err) {
      flash(err.message, true);
    }
  };

  const handleReply = async (id) => {
    const reply = window.prompt("Enter team reply for client:");
    if (!reply) return;
    try {
      await api.replyFeedback(id, reply);
      flash("Reply posted.");
      await refreshAll();
    } catch (err) {
      flash(err.message, true);
    }
  };

  if (!state || !metrics) {
    return (
      <div className="main">
        <h1>Loading TagTeam...</h1>
        {notice.text && <div className="alert">{notice.text}</div>}
      </div>
    );
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">TT</div>
          <span className="brand-name">TagTeam</span>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`nav-btn ${tab === t.id ? "active" : ""}`}
              onClick={() => { setNotice({ text: "", isError: false }); setTab(t.id); }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <>
              <strong>{user.name}</strong>
              <div>{user.role} ({user.access_role})</div>
              <button type="button" className="btn btn-secondary" style={{ marginTop: 10, width: "100%" }} onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <strong>Not Signed In</strong>
              <button type="button" className="btn" style={{ marginTop: 10, width: "100%" }} onClick={() => setTab("auth")}>
                Sign In
              </button>
            </>
          )}
        </div>
      </aside>

      <main className="main">
        {notice.text && (
          <div className={`alert ${notice.isError ? "" : "ok"}`}>{notice.text}</div>
        )}

        {tab === "dashboard" && (
          <>
            <header className="page-header">
              <div>
                <h1>{state.project.name}</h1>
                <p className="subtitle">Live React dashboard backed by PHP/MySQL + FastAPI Critical-Path Analyzer.</p>
              </div>
              <button type="button" className="btn" onClick={() => setTab("reports")}>+ Log Daily Report</button>
            </header>

            <section className="grid grid-4">
              <article className="card">
                <p className="stat-label">Overall Completion</p>
                <p className="stat-value">{metrics.overallProgress}%</p>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${metrics.overallProgress}%` }} /></div>
                <p className="subtitle">{metrics.completed} of {metrics.total} tasks done</p>
              </article>
              <article className="card">
                <p className="stat-label">Work Remaining</p>
                <p className="stat-value">{metrics.remaining} Tasks</p>
                <p className="subtitle">{metrics.phaseStats.filter((p) => p.progress < 100).length} phases left</p>
              </article>
              <article className="card">
                <p className="stat-label">Critical Items</p>
                <p className="stat-value">{metrics.criticalTasks.length}</p>
                <p className="subtitle">Flagged by reports &amp; priority</p>
              </article>
              <article className="card">
                <p className="stat-label">Schedule Health</p>
                <p className="stat-value">{analysis ? analysis.healthStatus : (metrics.slipDays > 0 ? `+${metrics.slipDays}d slip` : "On Track")}</p>
                <p className="subtitle">
                  {analysis ? `Risk Score: ${analysis.riskScore}/100 • Est: ${analysis.projectedEndDate}` : "Start FastAPI on :8001 for risk score"}
                </p>
              </article>
            </section>

            <section className="grid grid-2">
              <article className="card">
                <h2>Critical Path &amp; Urgent Actions</h2>
                <ul className="list">
                  {(analysis?.recommendations?.length ? analysis.recommendations : metrics.criticalTasks).map((item) => (
                    <li key={item.taskId || item.id} className="list-item critical">
                      <div>
                        <strong>{item.title}</strong>
                        <p className="subtitle">{item.owner} &bull; {item.reason || item.blocker || "Critical path item"}</p>
                      </div>
                      <span className="badge badge-critical">Due {item.dueDate}</span>
                    </li>
                  ))}
                  {!metrics.criticalTasks.length && !analysis?.recommendations?.length && (
                    <li className="list-item"><strong>No critical blockers</strong><span className="badge badge-done">Clear</span></li>
                  )}
                </ul>
              </article>

              <article className="card">
                <h2>Done vs. Remaining Phases</h2>
                <ul className="list">
                  {metrics.phaseStats.map((p) => (
                    <li key={p.id} className="list-item">
                      <div style={{ flex: 1 }}>
                        <strong>{p.title}</strong>
                        <div className="progress-track">
                          <div className={`progress-fill ${p.progress === 100 ? "success" : ""}`} style={{ width: `${p.progress}%` }} />
                        </div>
                      </div>
                      <span className={`badge ${p.progress === 100 ? "badge-done" : "badge-progress"}`}>{p.progress}%</span>
                    </li>
                  ))}
                </ul>
              </article>
            </section>
          </>
        )}

        {tab === "scope" && (
          <section className="grid grid-2">
            <article className="card">
              <h2>Add Scope of Work Document</h2>
              <form className="form-stack" onSubmit={handleScopeSubmit}>
                <div className="form-group">
                  <label>Document Title</label>
                  <input value={scopeForm.title} onChange={(e) => setScopeForm({ ...scopeForm, title: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Phase</label>
                    <select value={scopeForm.phase} onChange={(e) => setScopeForm({ ...scopeForm, phase: e.target.value })}>
                      {state.project.phases.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Target Date</label>
                    <input type="date" value={scopeForm.targetDate} onChange={(e) => setScopeForm({ ...scopeForm, targetDate: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Key Deliverables</label>
                  <textarea value={scopeForm.notes} onChange={(e) => setScopeForm({ ...scopeForm, notes: e.target.value })} />
                </div>
                <button type="submit" className="btn">Save Scope Document</button>
              </form>
            </article>

            <article className="card">
              <h2>Uploaded Scope Documents</h2>
              <ul className="list">
                {state.scopeDocs.map((d) => (
                  <li key={d.id} className="list-item">
                    <div>
                      <strong>{d.title}</strong>
                      <p className="subtitle">{d.phase} &bull; {d.notes}</p>
                    </div>
                    <span className="badge badge-progress">{d.status}</span>
                  </li>
                ))}
              </ul>
            </article>
          </section>
        )}

        {tab === "team" && (
          <>
            <section className="grid grid-2">
              <article className="card">
                <h2>Add Duty / Task</h2>
                <form className="form-stack" onSubmit={handleTaskSubmit}>
                  <div className="form-group">
                    <label>Task Name</label>
                    <input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Owner</label>
                      <select value={taskForm.owner} onChange={(e) => setTaskForm({ ...taskForm, owner: e.target.value })}>
                        {state.team.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Due Date</label>
                      <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} required />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Phase</label>
                      <select value={taskForm.phase} onChange={(e) => setTaskForm({ ...taskForm, phase: e.target.value })}>
                        {state.project.phases.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Priority</label>
                      <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                        <option value="Normal">Normal</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn">Add Task</button>
                </form>
              </article>

              <article className="card">
                <h2>Project Team</h2>
                <ul className="list">
                  {state.team.map((m) => (
                    <li key={m.name} className="list-item">
                      <div>
                        <strong>{m.name}</strong> &mdash; {m.role}
                        <p className="subtitle">{state.tasks.filter((t) => t.owner === m.name && t.progress < 100).length} active tasks</p>
                      </div>
                      <button type="button" className="btn btn-secondary" onClick={() => setMemberFilter(m.name)}>View Tasks</button>
                    </li>
                  ))}
                </ul>
              </article>
            </section>

            <section className="card">
              <div className="page-header" style={{ marginBottom: 12 }}>
                <h2>Divided Tasks</h2>
                <select style={{ maxWidth: 240 }} value={memberFilter} onChange={(e) => setMemberFilter(e.target.value)}>
                  <option value="ALL">All Team Members</option>
                  {state.team.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                </select>
              </div>
              <table>
                <thead>
                  <tr><th>Owner</th><th>Task</th><th>Phase</th><th>Due</th><th>Progress</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {state.tasks
                    .filter((t) => memberFilter === "ALL" || t.owner === memberFilter)
                    .map((t) => (
                      <tr key={t.id}>
                        <td>{t.owner}</td>
                        <td>{t.title}</td>
                        <td>{t.phase}</td>
                        <td>{t.dueDate}</td>
                        <td>{t.progress}%</td>
                        <td>{badgeForTask(t)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>
          </>
        )}

        {tab === "reports" && (
          <section className="grid grid-2">
            <article className="card">
              <h2>Submit Daily Report</h2>
              <form className="form-stack" onSubmit={handleReportSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Team Member</label>
                    <select value={reportForm.member} onChange={(e) => setReportForm({ ...reportForm, member: e.target.value })}>
                      {state.team.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Date</label>
                    <input type="date" value={reportForm.date} onChange={(e) => setReportForm({ ...reportForm, date: e.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Assigned Task</label>
                  <select value={reportForm.taskId} onChange={(e) => setReportForm({ ...reportForm, taskId: e.target.value })}>
                    {state.tasks.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.progress}%)</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Updated % Complete</label>
                    <input type="number" min="0" max="100" value={reportForm.progress} onChange={(e) => setReportForm({ ...reportForm, progress: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Timeline Impact (Days)</label>
                    <input type="number" min="-10" max="30" value={reportForm.impactDays} onChange={(e) => setReportForm({ ...reportForm, impactDays: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Work Completed Today</label>
                  <textarea value={reportForm.workDone} onChange={(e) => setReportForm({ ...reportForm, workDone: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Blockers (Optional)</label>
                  <textarea value={reportForm.blockers} onChange={(e) => setReportForm({ ...reportForm, blockers: e.target.value })} />
                </div>
                <button type="submit" className="btn">Submit Daily Report</button>
              </form>
            </article>

            <article className="card">
              <h2>Recent Daily Reports</h2>
              <ul className="list">
                {state.dailyReports.map((r) => (
                  <li key={r.id} className={`list-item ${r.blockers || r.impactDays > 0 ? "critical" : ""}`}>
                    <div>
                      <strong>{r.member}</strong> &mdash; {r.taskTitle}
                      <p className="subtitle">{r.date} &bull; {r.progress}% &bull; {r.workDone}{r.blockers ? ` • Blocker: ${r.blockers}` : ""}</p>
                    </div>
                    <span className={`badge ${r.impactDays > 0 ? "badge-critical" : "badge-done"}`}>
                      {r.impactDays > 0 ? `+${r.impactDays}d slip` : "On Track"}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          </section>
        )}

        {tab === "client" && (
          <>
            <section className="grid grid-2">
              <article className="card">
                <h2>Client Progress Snapshot</h2>
                <p className="stat-label">Overall Completion: {metrics.overallProgress}%</p>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${metrics.overallProgress}%` }} /></div>
                <p className="subtitle"><strong>Completed:</strong> {metrics.completed} of {metrics.total} tasks</p>
                <p className="subtitle"><strong>Estimated Handover:</strong> {analysis?.projectedEndDate || state.project.baseEndDate}</p>
              </article>

              <article className="card">
                <h2>Ask a Question / Leave Feedback</h2>
                <form className="form-stack" onSubmit={handleFeedbackSubmit}>
                  <div className="form-group">
                    <label>Topic</label>
                    <input value={feedbackForm.topic} onChange={(e) => setFeedbackForm({ ...feedbackForm, topic: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Message</label>
                    <textarea value={feedbackForm.message} onChange={(e) => setFeedbackForm({ ...feedbackForm, message: e.target.value })} required />
                  </div>
                  <button type="submit" className="btn">Send to Team</button>
                </form>
              </article>
            </section>

            <section className="card">
              <h2>Questions &amp; Team Responses</h2>
              <ul className="list">
                {state.clientFeedback.map((f) => (
                  <li key={f.id} className="list-item">
                    <div>
                      <strong>{f.topic}:</strong> {f.message}
                      <p className="subtitle"><strong>Reply:</strong> {f.reply}</p>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className={`badge ${f.status === "Answered" ? "badge-done" : "badge-progress"}`}>{f.status}</span>
                      {user && user.access_role !== "client" && (
                        <button type="button" className="btn btn-secondary" onClick={() => handleReply(f.id)}>Reply</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {tab === "auth" && (
          <section className="card" style={{ maxWidth: 480 }}>
            <h2>Sign In to TagTeam</h2>
            <form className="form-stack" onSubmit={handleLogin}>
              <div className="form-group">
                <label>Email</label>
                <input value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
              </div>
              <button type="submit" className="btn">Sign In</button>
            </form>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setLoginForm({ email: "samuel@tagteam.local", password: "password123" })}>Lead</button>
              <button type="button" className="btn btn-secondary" onClick={() => setLoginForm({ email: "marcus@tagteam.local", password: "password123" })}>Member</button>
              <button type="button" className="btn btn-secondary" onClick={() => setLoginForm({ email: "client@oakridge.local", password: "password123" })}>Client</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
