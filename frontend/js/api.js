// Small fetch wrapper that automatically attaches the JWT token and base URL.
const API_BASE = "/api";

function getToken() {
  return localStorage.getItem("edumind_token");
}

function getUser() {
  const raw = localStorage.getItem("edumind_user");
  return raw ? JSON.parse(raw) : null;
}

function setSession(user, token) {
  localStorage.setItem("edumind_user", JSON.stringify(user));
  localStorage.setItem("edumind_token", token);
}

function clearSession() {
  localStorage.removeItem("edumind_user");
  localStorage.removeItem("edumind_token");
}

async function api(path, { method = "GET", body, isFormData = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!isFormData) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.error ? `: ${data.error}` : "";
    throw new Error(`${data.message || `Request failed (${res.status})`}${detail}`);
  }
  return data;
}

// Redirect helper based on role, used after login/register
function redirectToDashboard(role) {
  if (role === "student") window.location.href = "student-dashboard.html";
  else if (role === "faculty") window.location.href = "faculty-dashboard.html";
  else if (role === "admin") window.location.href = "admin-dashboard.html";
  else window.location.href = "index.html";
}

// Guard: call at the top of every protected page
function requireAuth(allowedRoles = []) {
  const user = getUser();
  if (!user || !getToken()) {
    window.location.href = "index.html";
    return null;
  }
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    redirectToDashboard(user.role);
    return null;
  }
  return user;
}

function logout() {
  // Guard against opening it twice if the button gets clicked repeatedly
  if (document.getElementById("logoutConfirmOverlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "logoutConfirmOverlay";
  overlay.className = "confirm-overlay";
  overlay.innerHTML = `
    <div class="confirm-dialog">
      <div class="confirm-icon">🚪</div>
      <h5>Log out of EduMind AI?</h5>
      <p>You'll need to log back in to access your dashboard again.</p>
      <div class="confirm-actions">
        <button class="btn btn-outline-secondary btn-sm" id="logoutCancelBtn">Cancel</button>
        <button class="btn btn-brand btn-sm" id="logoutConfirmBtn">Log out</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  document.getElementById("logoutCancelBtn").addEventListener("click", close);
  document.getElementById("logoutConfirmBtn").addEventListener("click", () => {
    clearSession();
    window.location.href = "index.html";
  });
  // Clicking the dimmed backdrop also cancels
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  // Escape key cancels
  document.addEventListener("keydown", function escHandler(e) {
    if (e.key === "Escape") {
      close();
      document.removeEventListener("keydown", escHandler);
    }
  });
}
