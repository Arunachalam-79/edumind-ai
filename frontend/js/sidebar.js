/**
 * Builds the app sidebar (brand, nav links, notification bell, user info,
 * theme toggle, logout) into whatever element has id="appSidebar". Nav links
 * are role-aware since courses.html / course-detail.html / quiz-history.html
 * are shared across roles. Must run AFTER api.js (needs getUser()) and
 * BEFORE any page script that reads #welcomeMsg / #userAvatar, since this is
 * what creates them.
 */
(function () {
  const container = document.getElementById("appSidebar");
  if (!container) return;

  const user = getUser();
  if (!user) return; // requireAuth() on the page itself handles the redirect

  const currentPage = window.location.pathname.split("/").pop();

  const NAV_BY_ROLE = {
    student: [
      { href: "student-dashboard.html", icon: "📊", label: "Dashboard" },
      { href: "courses.html", icon: "📚", label: "Courses", matches: ["courses.html", "course-detail.html"] },
      { href: "quiz-history.html", icon: "📝", label: "Quiz History" },
      { href: "leaderboard.html", icon: "🏆", label: "Leaderboard" },
      { href: "certificates.html", icon: "🎓", label: "Certificates" },
    ],
    faculty: [
      { href: "faculty-dashboard.html", icon: "📊", label: "Dashboard" },
      { href: "courses.html", icon: "📚", label: "Courses", matches: ["courses.html", "course-detail.html"] },
      { href: "leaderboard.html", icon: "🏆", label: "Leaderboard" },
    ],
    admin: [
      { href: "admin-dashboard.html", icon: "📊", label: "Dashboard" },
      { href: "courses.html", icon: "📚", label: "Courses", matches: ["courses.html", "course-detail.html"] },
      { href: "leaderboard.html", icon: "🏆", label: "Leaderboard" },
    ],
  };

  const links = NAV_BY_ROLE[user.role] || NAV_BY_ROLE.student;

  const navHtml = links
    .map((link) => {
      const matchList = link.matches || [link.href];
      const isActive = matchList.includes(currentPage);
      return `<a href="${link.href}" class="sidebar-link${isActive ? " active" : ""}">${link.icon} ${link.label}</a>`;
    })
    .join("");

  container.innerHTML = `
    <a href="${links[0].href}" class="sidebar-brand">🎓 EduMind AI</a>
    <nav class="sidebar-nav">${navHtml}</nav>
    <div class="sidebar-footer">
      <div class="d-flex align-items-center justify-content-between mb-3">
        <div class="user-chip mb-0">
          <div class="user-avatar" id="userAvatar">${user.name.charAt(0).toUpperCase()}</div>
          <span id="welcomeMsg">Hi, ${user.name}</span>
        </div>
        <div class="notification-bell-wrap">
          <button class="theme-toggle-btn" id="notificationBellBtn" title="Notifications">🔔</button>
          <span class="notification-dot d-none" id="notificationDot"></span>
          <div class="notification-panel d-none" id="notificationPanel">
            <div class="notification-panel-header">
              <span>Notifications</span>
              <button class="small-link-btn" id="markAllReadBtn">Mark all read</button>
            </div>
            <div id="notificationList"><p class="text-muted small p-3 mb-0">Loading...</p></div>
          </div>
        </div>
      </div>
      <div class="sidebar-actions">
        <button class="theme-toggle-btn" id="themeToggleBtn" onclick="toggleTheme()" title="Toggle dark mode">🌙</button>
        <button class="btn btn-outline-secondary btn-sm" onclick="logout()">Logout</button>
      </div>
    </div>
  `;

  initNotifications();
})();

async function initNotifications() {
  const bellBtn = document.getElementById("notificationBellBtn");
  const panel = document.getElementById("notificationPanel");
  const dot = document.getElementById("notificationDot");
  const list = document.getElementById("notificationList");
  const markAllBtn = document.getElementById("markAllReadBtn");

  async function loadNotifications() {
    try {
      const data = await api("/notifications/mine");
      dot.classList.toggle("d-none", data.unreadCount === 0);

      list.innerHTML = data.notifications.length
        ? data.notifications
            .map(
              (n) => `
          <div class="notification-item ${n.read ? "" : "unread"}" data-id="${n._id}">
            <div class="fw-semibold small">${n.title}</div>
            <div class="text-muted small">${n.message}</div>
            <div class="text-muted" style="font-size:0.7rem;">${new Date(n.createdAt).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}</div>
          </div>`
            )
            .join("")
        : `<p class="text-muted small p-3 mb-0">No notifications yet.</p>`;

      list.querySelectorAll(".notification-item.unread").forEach((el) => {
        el.addEventListener("click", async () => {
          await api(`/notifications/${el.dataset.id}/read`, { method: "PUT" });
          el.classList.remove("unread");
          loadNotifications();
        });
      });
    } catch (err) {
      list.innerHTML = `<p class="text-danger small p-3 mb-0">${err.message}</p>`;
    }
  }

  bellBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    panel.classList.toggle("d-none");
    if (!panel.classList.contains("d-none")) loadNotifications();
  });

  markAllBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    await api("/notifications/read-all", { method: "PUT" });
    loadNotifications();
  });

  document.addEventListener("click", (e) => {
    if (!panel.contains(e.target) && e.target !== bellBtn) panel.classList.add("d-none");
  });

  loadNotifications();
}
