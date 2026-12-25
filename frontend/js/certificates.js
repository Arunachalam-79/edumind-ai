const user = requireAuth(["student"]);

loadCertificates();

async function loadCertificates() {
  const container = document.getElementById("certificatesList");
  try {
    const certificates = await api("/certificates/mine");

    if (!certificates.length) {
      container.innerHTML = `
        <p class="text-muted small mb-0">
          No certificates yet. Score 70% or higher on a quiz to earn one —
          <a href="courses.html">browse your courses</a> to get started.
        </p>`;
      return;
    }

    container.innerHTML = `
      <div class="row g-3">
        ${certificates
          .map(
            (c) => `
          <div class="col-md-6">
            <div class="certificate-card">
              <div class="certificate-icon">🎓</div>
              <div class="fw-semibold">${c.title}</div>
              <div class="text-muted small mb-2">${c.course?.title || ""} · ${new Date(c.issuedAt).toLocaleDateString()}</div>
              ${c.score ? `<span class="topic-badge topic-strong mb-2">${c.score}%</span><br/>` : ""}
              <a href="${c.fileUrl}" target="_blank" class="btn btn-brand btn-sm mt-2">Download PDF</a>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p class="text-danger small mb-0">${err.message}</p>`;
  }
}
