/**
 * Applies a subtle pointer-tracked 3D tilt to any element with the class
 * "tilt-card" — used for the stat cards and the login hero flashcard stack.
 * Respects prefers-reduced-motion (does nothing if the user has that set).
 */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const MAX_TILT_DEG = 7;

  function attachTilt(el) {
    el.style.transformStyle = "preserve-3d";

    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${px * MAX_TILT_DEG}deg) rotateX(${-py * MAX_TILT_DEG}deg) translateY(-3px)`;
    });

    el.addEventListener("mouseleave", () => {
      el.style.transform = "";
    });
  }

  function init() {
    document.querySelectorAll(".tilt-card").forEach(attachTilt);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
