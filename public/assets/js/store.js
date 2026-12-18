// TagTeam REST API v1 Client (Lessons 19-21: Auth Sessions, REST, CSRF Security)

const API_BASE = "api/v1/index.php?route=";
let cachedCsrfToken = "";

async function request(route, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (cachedCsrfToken) {
    headers["X-CSRF-Token"] = cachedCsrfToken;
  }

  const res = await fetch(API_BASE + encodeURIComponent(route), {
    credentials: "same-origin",
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const TagTeamAPI = {
  async getSession() {
    const data = await request("me");
    cachedCsrfToken = data.csrfToken || "";
    return data;
  },

  async login(email, password) {
    const data = await request("auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    cachedCsrfToken = data.csrfToken || "";
    return data.user;
  },

  async register({ name, role, email, password, access_role }) {
    const data = await request("auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, role, email, password, access_role })
    });
    cachedCsrfToken = data.csrfToken || "";
    return data.user;
  },

  async logout() {
    await request("auth/logout", { method: "POST" });
    cachedCsrfToken = "";
  },

  async getState() {
    return request("project");
  },

  async addScopeDoc(payload) {
    return request("scope-docs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },

  async addTask(payload) {
    return request("tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },

  async submitDailyReport(payload) {
    return request("daily-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },

  async addClientFeedback(payload) {
    return request("feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  },

  async replyClientFeedback(id, reply) {
    return request("feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, reply })
    });
  }
};
