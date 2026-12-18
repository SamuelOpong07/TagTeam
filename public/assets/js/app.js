// TagTeam Interactive Controller (Connected to REST API v1 + Role-Based Auth)
import { TagTeamAPI } from "./store.js";

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDate(isoDate) {
  if (!isoDate) return "TBD";
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function computeMetrics(state) {
  const tasks = state.tasks;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.progress >= 100).length;
  const remainingTasks = totalTasks - completedTasks;
  const overallProgress = totalTasks
    ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / totalTasks)
    : 0;

  const criticalTasks = tasks.filter(
    (t) => t.progress < 100 && (t.priority === "Critical" || Boolean(t.blocker))
  );

  const totalSlipDays = state.dailyReports.reduce((sum, r) => sum + (Number(r.impactDays) || 0), 0);
  const baseDate = new Date(state.project.baseEndDate + "T00:00:00");
  baseDate.setDate(baseDate.getDate() + totalSlipDays);
  const projectedFinish = baseDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  const phaseStats = state.project.phases.map((phase) => {
    const phaseTasks = tasks.filter((t) => t.phase === phase.id);
    const pct = phaseTasks.length
      ? Math.round(phaseTasks.reduce((s, t) => s + t.progress, 0) / phaseTasks.length)
      : 0;
    return { ...phase, progress: pct, taskCount: phaseTasks.length };
  });

  return {
    totalTasks,
    completedTasks,
    remainingTasks,
    overallProgress,
    criticalTasks,
    totalSlipDays,
    projectedFinish,
    phaseStats
  };
}

function getTaskBadge(task) {
  if (task.progress >= 100) return `<span class="badge badge-done">Completed</span>`;
  if (task.priority === "Critical" || task.blocker) return `<span class="badge badge-critical">Critical</span>`;
  if (task.priority === "High") return `<span class="badge badge-warning">At Risk</span>`;
  if (task.progress > 0) return `<span class="badge badge-progress">In Progress</span>`;
  return `<span class="badge">Not Started</span>`;
}

function renderSidebarAuth(user) {
  const footer = document.querySelector(".sidebar-footer");
  if (!footer) return;

  if (user) {
    footer.innerHTML = `
      <strong>${escapeHtml(user.name)}</strong><br>
      <span>${escapeHtml(user.role)} (${escapeHtml(user.access_role)})</span><br>
      <button id="logout-btn" type="button" class="btn btn-secondary" style="margin-top:10px;padding:6px 10px;font-size:0.8rem;width:100%;">Sign Out</button>
    `;
    const btn = document.getElementById("logout-btn");
    if (btn) {
      btn.addEventListener("click", async () => {
        await TagTeamAPI.logout();
        window.location.href = "login.html";
      });
    }
  } else {
    footer.innerHTML = `
      <strong>Not Signed In</strong><br>
      <a href="login.html" class="btn" style="margin-top:10px;padding:6px 10px;font-size:0.8rem;width:100%;text-align:center;">Sign In</a>
    `;
  }
}

function handleActionError(err) {
  const msg = err && err.message ? err.message : "Action failed.";
  alert(msg);
  if (msg.toLowerCase().includes("authentication required")) {
    window.location.href = "login.html";
  }
}

// 1. Dashboard Page
function renderDashboard(state) {
  const metricsEl = document.getElementById("dashboard-metrics");
  if (!metricsEl) return;

  const m = computeMetrics(state);
  const slipBadge =
    m.totalSlipDays > 0
      ? `<span class="badge badge-warning">+${m.totalSlipDays} day${m.totalSlipDays === 1 ? "" : "s"} slip</span>`
      : m.totalSlipDays < 0
      ? `<span class="badge badge-done">${m.totalSlipDays} days ahead</span>`
      : `<span class="badge badge-done">On schedule</span>`;

  metricsEl.innerHTML = `
    <article class="card">
      <p class="stat-label">Overall Completion</p>
      <p class="stat-value">${m.overallProgress}%</p>
      <div class="progress-track"><div class="progress-fill" style="width: ${m.overallProgress}%;"></div></div>
      <p class="stat-note">${m.completedTasks} of ${m.totalTasks} tasks done</p>
    </article>
    <article class="card">
      <p class="stat-label">Work Remaining</p>
      <p class="stat-value">${m.remainingTasks} Tasks</p>
      <p class="stat-note">${m.phaseStats.filter((p) => p.progress < 100).length} phases remaining</p>
    </article>
    <article class="card">
      <p class="stat-label">Critical Items</p>
      <p class="stat-value">${m.criticalTasks.length}</p>
      <p class="stat-note">Needs immediate attention</p>
    </article>
    <article class="card">
      <p class="stat-label">Projected Finish</p>
      <p class="stat-value">${m.projectedFinish.replace(/, \d{4}$/, "")}</p>
      <p class="stat-note">${slipBadge}</p>
    </article>
  `;

  const criticalList = document.getElementById("critical-list");
  if (criticalList) {
    criticalList.innerHTML = m.criticalTasks.length
      ? m.criticalTasks
          .map(
            (t) => `
        <li class="list-item critical">
          <div>
            <strong>${escapeHtml(t.title)}</strong>
            <p class="subtitle">Assigned to: <em>${escapeHtml(t.owner)}</em>${t.blocker ? " &bull; " + escapeHtml(t.blocker) : ""}</p>
          </div>
          <span class="badge badge-critical">Due ${formatDate(t.dueDate)}</span>
        </li>`
          )
          .join("")
      : `<li class="list-item"><div><strong>No critical blockers</strong><p class="subtitle">All active tasks are moving on track.</p></div><span class="badge badge-done">Clear</span></li>`;
  }

  const phaseList = document.getElementById("phase-list");
  if (phaseList) {
    phaseList.innerHTML = m.phaseStats
      .map((p) => {
        const fillClass = p.progress === 100 ? "success" : p.progress >= 50 ? "" : "warning";
        const badge =
          p.progress === 100
            ? `<span class="badge badge-done">Done</span>`
            : p.progress > 0
            ? `<span class="badge badge-progress">${p.progress}%</span>`
            : `<span class="badge">Not Started</span>`;
        return `
        <li class="list-item">
          <div style="flex:1;">
            <strong>${escapeHtml(p.title)}</strong>
            <div class="progress-track"><div class="progress-fill ${fillClass}" style="width: ${p.progress}%;"></div></div>
          </div>
          ${badge}
        </li>`;
      })
      .join("");
  }

  const timelineBody = document.getElementById("timeline-body");
  if (timelineBody) {
    timelineBody.innerHTML = state.tasks
      .map(
        (t) => `
      <tr>
        <td>${escapeHtml(t.title)}</td>
        <td>${escapeHtml(t.owner)}</td>
        <td>${escapeHtml(t.phase)}</td>
        <td>${formatDate(t.dueDate)}</td>
        <td>${t.progress}%</td>
        <td>${getTaskBadge(t)}</td>
      </tr>`
      )
      .join("");
  }
}

// 2. Scope of Work Page
function initScopePage(state) {
  const docsList = document.getElementById("scope-docs-list");
  const breakdownList = document.getElementById("scope-breakdown-list");
  const form = document.getElementById("scope-form");
  if (!docsList) return;

  const renderDocs = (s) => {
    docsList.innerHTML = s.scopeDocs
      .map(
        (d) => `
      <li class="list-item">
        <div>
          <strong>${escapeHtml(d.title)}</strong>
          <p class="subtitle">Uploaded ${formatDate(d.uploadedAt)} &bull; ${escapeHtml(d.phase)} &bull; ${escapeHtml(d.notes)}</p>
        </div>
        <span class="badge badge-progress">${escapeHtml(d.status)}</span>
      </li>`
      )
      .join("");

    if (breakdownList) {
      const m = computeMetrics(s);
      breakdownList.innerHTML = m.phaseStats
        .map(
          (p) => `
        <li class="list-item">
          <div>
            <strong>${escapeHtml(p.title)}</strong>
            <p class="subtitle">${escapeHtml(p.desc)}</p>
          </div>
          <span class="badge ${p.progress === 100 ? "badge-done" : p.progress > 0 ? "badge-progress" : ""}">${
            p.progress === 100 ? "Completed" : p.progress > 0 ? `${p.progress}% Done` : "Planned"
          }</span>
        </li>`
        )
        .join("");
    }
  };

  renderDocs(state);

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const fileInput = document.getElementById("scope-file");
        const fileName = fileInput && fileInput.files[0] ? fileInput.files[0].name : "";
        const rawTitle = document.getElementById("doc-title").value.trim();
        await TagTeamAPI.addScopeDoc({
          title: fileName ? `${rawTitle} (${fileName})` : rawTitle,
          phase: document.getElementById("doc-phase").value,
          targetDate: document.getElementById("target-date").value,
          notes: document.getElementById("scope-notes").value.trim()
        });
        form.reset();
        renderDocs(await TagTeamAPI.getState());
      } catch (err) {
        handleActionError(err);
      }
    });
  }
}

// 3. Team & Tasks Page
function initTeamPage(state) {
  const rosterList = document.getElementById("team-roster-list");
  const tasksBody = document.getElementById("team-tasks-body");
  const filterSelect = document.getElementById("member-filter");
  const form = document.getElementById("task-form");
  if (!tasksBody) return;

  const renderTeam = (s) => {
    const selectedMember = filterSelect ? filterSelect.value : "ALL";

    if (rosterList) {
      rosterList.innerHTML = s.team
        .map((member) => {
          const memberTasks = s.tasks.filter((t) => t.owner === member.name && t.progress < 100);
          const criticalCount = memberTasks.filter((t) => t.priority === "Critical" || t.blocker).length;
          const badge =
            criticalCount > 0
              ? `<span class="badge badge-critical">${criticalCount} Critical</span>`
              : `<span class="badge badge-done">On Track</span>`;
          return `
          <li class="list-item">
            <div>
              <strong>${escapeHtml(member.name)}</strong> &mdash; ${escapeHtml(member.role)}
              <p class="subtitle">${memberTasks.length} active task${memberTasks.length === 1 ? "" : "s"}</p>
            </div>
            ${badge}
          </li>`;
        })
        .join("");
    }

    const visibleTasks =
      selectedMember === "ALL" ? s.tasks : s.tasks.filter((t) => t.owner === selectedMember);

    tasksBody.innerHTML = visibleTasks.length
      ? visibleTasks
          .map(
            (t) => `
        <tr>
          <td>${escapeHtml(t.owner)}</td>
          <td>${escapeHtml(t.title)}</td>
          <td>${escapeHtml(t.phase)}</td>
          <td>${escapeHtml(t.priority)}</td>
          <td>${formatDate(t.dueDate)}</td>
          <td>${t.progress}% ${getTaskBadge(t)}</td>
        </tr>`
          )
          .join("")
      : `<tr><td colspan="6">No tasks assigned to this member yet.</td></tr>`;
  };

  renderTeam(state);

  if (filterSelect) {
    filterSelect.addEventListener("change", async () => {
      renderTeam(await TagTeamAPI.getState());
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await TagTeamAPI.addTask({
          title: document.getElementById("task-title").value.trim(),
          owner: document.getElementById("task-owner").value,
          phase: document.getElementById("task-phase").value,
          priority: document.getElementById("task-priority").value,
          dueDate: document.getElementById("task-due").value
        });
        form.reset();
        renderTeam(await TagTeamAPI.getState());
      } catch (err) {
        handleActionError(err);
      }
    });
  }
}

// 4. Daily Reports Page
function initReportsPage(state) {
  const reportsList = document.getElementById("recent-reports-list");
  const taskSelect = document.getElementById("report-task");
  const form = document.getElementById("daily-report-form");
  if (!reportsList) return;

  const populateTasks = (s) => {
    if (!taskSelect) return;
    taskSelect.innerHTML = s.tasks
      .map(
        (t) =>
          `<option value="${t.id}">${escapeHtml(t.title)} (${escapeHtml(t.owner)} — ${t.progress}%)</option>`
      )
      .join("");
  };

  const renderReports = (s) => {
    populateTasks(s);
    reportsList.innerHTML = s.dailyReports
      .map((r) => {
        const isCritical = Boolean(r.blockers) || r.impactDays > 0;
        const badge =
          r.impactDays > 0
            ? `<span class="badge badge-critical">+${r.impactDays}d slip</span>`
            : r.blockers
            ? `<span class="badge badge-warning">Blocker</span>`
            : `<span class="badge badge-done">On Track</span>`;
        return `
        <li class="list-item ${isCritical ? "critical" : ""}">
          <div>
            <strong>${escapeHtml(r.member)}</strong> &mdash; ${escapeHtml(r.taskTitle)}
            <p class="subtitle">${formatDate(r.date)} &bull; ${r.progress}% done &bull; ${escapeHtml(r.workDone)}${
          r.blockers ? " &bull; <strong>Blocker:</strong> " + escapeHtml(r.blockers) : ""
        }</p>
          </div>
          ${badge}
        </li>`;
      })
      .join("");
  };

  renderReports(state);

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await TagTeamAPI.submitDailyReport({
          member: document.getElementById("report-member").value,
          taskId: document.getElementById("report-task").value,
          date: document.getElementById("report-date").value,
          progress: document.getElementById("report-percent").value,
          impactDays: document.getElementById("report-impact").value,
          workDone: document.getElementById("work-done").value,
          blockers: document.getElementById("blockers").value
        });
        form.reset();
        document.getElementById("report-date").value = new Date().toISOString().slice(0, 10);
        renderReports(await TagTeamAPI.getState());
      } catch (err) {
        handleActionError(err);
      }
    });
  }
}

// 5. Client Portal Page
function initClientPage(state) {
  const snapshotEl = document.getElementById("client-snapshot");
  const badgeEl = document.getElementById("client-progress-badge");
  const feedbackList = document.getElementById("client-feedback-list");
  const form = document.getElementById("client-feedback-form");
  if (!feedbackList) return;

  const renderClient = (s) => {
    const m = computeMetrics(s);
    if (badgeEl) badgeEl.textContent = `Project ${m.overallProgress}% Complete`;
    if (snapshotEl) {
      const nextTask = s.tasks.find((t) => t.progress < 100);
      snapshotEl.innerHTML = `
        <h2>Project Snapshot</h2>
        <p class="stat-label">Overall Progress (${m.overallProgress}%)</p>
        <div class="progress-track"><div class="progress-fill" style="width: ${m.overallProgress}%;"></div></div>
        <p class="subtitle"><strong>Completed:</strong> ${m.completedTasks} of ${m.totalTasks} tasks finished.</p>
        <p class="subtitle"><strong>Up Next:</strong> ${nextTask ? escapeHtml(nextTask.title) : "Ready for final handover!"}</p>
        <p class="subtitle"><strong>Estimated Handover:</strong> ${m.projectedFinish}</p>
      `;
    }

    feedbackList.innerHTML = s.clientFeedback
      .map(
        (f) => `
      <li class="list-item">
        <div>
          <strong>${escapeHtml(f.topic)}:</strong> ${escapeHtml(f.message)}
          <p class="subtitle"><strong>Team Update:</strong> ${escapeHtml(f.reply)} &bull; ${formatDate(f.createdAt)}</p>
        </div>
        <span class="badge ${f.status === "Answered" ? "badge-done" : "badge-progress"}">${escapeHtml(f.status)}</span>
      </li>`
      )
      .join("");
  };

  renderClient(state);

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await TagTeamAPI.addClientFeedback({
          topic: document.getElementById("feedback-topic").value,
          message: document.getElementById("feedback-message").value
        });
        form.reset();
        renderClient(await TagTeamAPI.getState());
      } catch (err) {
        handleActionError(err);
      }
    });
  }
}

// 6. Login & Register Page
function initAuthPage() {
  const loginForm = document.getElementById("login-form");
  const regForm = document.getElementById("register-form");
  const msgBox = document.getElementById("auth-message");
  if (!loginForm) return;

  const showMsg = (text, isError = false) => {
    if (!msgBox) return;
    msgBox.style.display = "block";
    msgBox.style.borderLeft = `4px solid ${isError ? "var(--danger)" : "var(--success)"}`;
    msgBox.textContent = text;
  };

  document.querySelectorAll(".demo-fill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("login-email").value = btn.dataset.email || "";
      document.getElementById("login-password").value = "password123";
    });
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const user = await TagTeamAPI.login(
        document.getElementById("login-email").value.trim(),
        document.getElementById("login-password").value
      );
      showMsg(`Signed in as ${user.name} (${user.access_role}). Redirecting...`);
      window.location.href = user.access_role === "client" ? "client.html" : "index.html";
    } catch (err) {
      showMsg(err.message, true);
    }
  });

  if (regForm) {
    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const user = await TagTeamAPI.register({
          name: document.getElementById("reg-name").value.trim(),
          role: document.getElementById("reg-role").value.trim(),
          access_role: document.getElementById("reg-access").value,
          email: document.getElementById("reg-email").value.trim(),
          password: document.getElementById("reg-password").value
        });
        showMsg(`Account created for ${user.name}. Redirecting...`);
        window.location.href = user.access_role === "client" ? "client.html" : "index.html";
      } catch (err) {
        showMsg(err.message, true);
      }
    });
  }
}

// Bootstrap current page
async function init() {
  try {
    const session = await TagTeamAPI.getSession();
    renderSidebarAuth(session.user);
    initAuthPage();

    if (document.getElementById("login-form")) return;

    const state = await TagTeamAPI.getState();
    renderDashboard(state);
    initScopePage(state);
    initTeamPage(state);
    initReportsPage(state);
    initClientPage(state);
  } catch (err) {
    console.error("TagTeam init error:", err);
  }
}

document.addEventListener("DOMContentLoaded", init);
