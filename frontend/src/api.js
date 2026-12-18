// TagTeam React API Client — Talks to PHP/MySQL REST v1 + FastAPI Analyzer

let csrfToken = "";

async function apiRequest(route, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (csrfToken) headers["X-CSRF-Token"] = csrfToken;

  const res = await fetch(`/api/v1/index.php?route=${encodeURIComponent(route)}`, {
    credentials: "same-origin",
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  async getSession() {
    const data = await apiRequest("me");
    csrfToken = data.csrfToken || "";
    return data.user;
  },
  async login(email, password) {
    const data = await apiRequest("auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    csrfToken = data.csrfToken || "";
    return data.user;
  },
  async register(payload) {
    const data = await apiRequest("auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    csrfToken = data.csrfToken || "";
    return data.user;
  },
  async logout() {
    await apiRequest("auth/logout", { method: "POST" });
    csrfToken = "";
  },
  getProject() {
    return apiRequest("project");
  },
  addScopeDoc(payload) {
    return apiRequest("scope-docs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  addTask(payload) {
    return apiRequest("tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  submitReport(payload) {
    return apiRequest("daily-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  addFeedback(payload) {
    return apiRequest("feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },
  replyFeedback(id, reply) {
    return apiRequest("feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, reply })
    });
  },
  async analyzeProject(projectState) {
    try {
      const res = await fetch("/analyzer/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseEndDate: projectState.project.baseEndDate,
          tasks: projectState.tasks,
          dailyReports: projectState.dailyReports
        })
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }
};
