/**
 * Dark/light theme toggle. The actual theme application happens as early as
 * possible via a small inline script in each page's <head> (before first
 * paint, to avoid a flash of the wrong theme) — this file just handles the
 * toggle button's click behavior and keeping its icon in sync.
 *
 * Persisted in localStorage under "edumind_theme", so the chosen mode
 * carries across every page in the app, not just the one it was set on.
 */

function applyThemeIcon() {
  const btn = document.getElementById("themeToggleBtn");
  if (!btn) return;
  const theme = document.documentElement.getAttribute("data-theme") || "light";
  btn.textContent = theme === "dark" ? "☀️" : "🌙";
  btn.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("edumind_theme", next);
  applyThemeIcon();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", applyThemeIcon);
} else {
  applyThemeIcon();
}
