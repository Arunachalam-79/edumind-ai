// If already logged in, skip straight to dashboard
(function redirectIfLoggedIn() {
  const user = getUser();
  if (user && getToken()) redirectToDashboard(user.role);
})();

// --- Portal switcher (Student / Faculty / Admin) ---
const PORTAL_META = {
  student: { icon: "🎓", label: "Student" },
  faculty: { icon: "🧑‍🏫", label: "Faculty" },
  admin: { icon: "🛡️", label: "Admin" },
};
let selectedRole = "student";

function setPersona(role) {
  selectedRole = role;
  document.querySelectorAll(".portal-btn").forEach((b) => b.classList.toggle("active", b.dataset.role === role));
  document.getElementById("adminLink").classList.toggle("active", role === "admin");

  const meta = PORTAL_META[role];
  document.getElementById("authIcon").textContent = meta.icon;
  document.getElementById("regRole").value = role;
  updateAuthCopy();
}

function updateAuthCopy() {
  const meta = PORTAL_META[selectedRole];
  const isLogin = !document.getElementById("loginForm").classList.contains("d-none");
  document.getElementById("authTitle").textContent = `${meta.label} ${isLogin ? "Login" : "Registration"}`;
  document.getElementById("authSub").textContent = isLogin
    ? "Log in to continue where you left off."
    : `Create your ${meta.label.toLowerCase()} account to get started.`;
}

document.querySelectorAll(".portal-btn, #adminLink").forEach((btn) => {
  btn.addEventListener("click", () => setPersona(btn.dataset.role));
});
setPersona("student");

const alertBox = document.getElementById("alertBox");
function showError(msg) {
  alertBox.className = "alert alert-danger";
  alertBox.textContent = msg;
  alertBox.classList.remove("d-none");
}
function hideError() {
  alertBox.classList.add("d-none");
}

// Tab switching
document.querySelectorAll("#authTabs .nav-link").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#authTabs .nav-link").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    hideError();
    const tab = btn.dataset.tab;
    document.getElementById("loginForm").classList.toggle("d-none", tab !== "login");
    document.getElementById("registerForm").classList.toggle("d-none", tab !== "register");
    updateAuthCopy();
  });
});

// Login
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  try {
    const data = await api("/auth/login", {
      method: "POST",
      body: {
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value,
      },
    });
    setSession(data.user, data.token);

    if (data.user.role !== selectedRole) {
      // Account exists under a different role than the portal they picked —
      // don't block them, just let them know before redirecting.
      const actualLabel = PORTAL_META[data.user.role]?.label || data.user.role;
      alertBox.className = "alert alert-info";
      alertBox.textContent = `This account is registered as ${actualLabel}. Taking you to your ${actualLabel} dashboard...`;
      alertBox.classList.remove("d-none");
      setTimeout(() => redirectToDashboard(data.user.role), 1100);
    } else {
      redirectToDashboard(data.user.role);
    }
  } catch (err) {
    showError(err.message);
  }
});

// Register
document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  try {
    const data = await api("/auth/register", {
      method: "POST",
      body: {
        name: document.getElementById("regName").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPassword").value,
        role: document.getElementById("regRole").value,
        department: document.getElementById("regDepartment").value,
      },
    });
    setSession(data.user, data.token);
    redirectToDashboard(data.user.role);
  } catch (err) {
    showError(err.message);
  }
});
