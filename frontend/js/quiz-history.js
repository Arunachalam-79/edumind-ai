const user = requireAuth(["student"]);

loadHistory();

async function loadHistory() {
  try {
    const results = await api("/quizzes/results/mine");
    const container = document.getElementById("historyList");

    if (!results.length) {
      container.innerHTML = `<p class="text-muted small mb-0">You haven't attempted any quizzes yet. <a href="courses.html">Browse courses</a> to get started.</p>`;
      return;
    }

    container.innerHTML = `
      <p class="text-muted small mb-3">${results.length} attempt${results.length === 1 ? "" : "s"} on record — every quiz you've ever taken, kept permanently.</p>
      <div class="list-group list-group-flush">
        ${results
          .map((r) => {
            const date = new Date(r.createdAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            });
            const scoreClass = r.score >= 80 ? "topic-strong" : r.score < 60 ? "topic-weak" : "topic-recommend";
            return `
            <div class="list-group-item d-flex justify-content-between align-items-center">
              <div>
                <div class="fw-semibold">${r.quiz?.title || "Quiz"}</div>
                <div class="text-muted small">${r.course?.title || "Course"} · ${date}</div>
              </div>
              <div class="text-end">
                <span class="topic-badge ${scoreClass}">${r.score}%</span>
                <div class="text-muted small mt-1">${r.correctCount}/${r.totalQuestions} correct</div>
              </div>
            </div>`;
          })
          .join("")}
      </div>
    `;
  } catch (err) {
    document.getElementById("historyList").innerHTML = `<p class="text-danger small">${err.message}</p>`;
  }
}
