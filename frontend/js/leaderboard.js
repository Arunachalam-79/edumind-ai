const user = requireAuth();

loadLeaderboard();

async function loadLeaderboard() {
  const container = document.getElementById("leaderboardList");
  try {
    const rankings = await api("/leaderboard");

    if (!rankings.length) {
      container.innerHTML = `<p class="text-muted small mb-0">No quiz attempts recorded yet — the leaderboard fills in as students take quizzes.</p>`;
      return;
    }

    const medal = (rank) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`);

    container.innerHTML = `
      <div class="list-group list-group-flush">
        ${rankings
          .map(
            (r) => `
          <div class="list-group-item d-flex justify-content-between align-items-center ${r.studentId === user?._id ? "leaderboard-you" : ""}">
            <div class="d-flex align-items-center gap-3">
              <div class="leaderboard-rank">${medal(r.rank)}</div>
              <div>
                <div class="fw-semibold">${r.name}${r.studentId === user?._id ? " (you)" : ""}</div>
                <div class="text-muted small">${r.quizzesTaken} quiz${r.quizzesTaken === 1 ? "" : "zes"} taken · 🔥 ${r.learningStreak} day streak</div>
              </div>
            </div>
            <span class="topic-badge ${r.averageScore >= 80 ? "topic-strong" : r.averageScore < 60 ? "topic-weak" : "topic-recommend"}">${r.averageScore}% avg</span>
          </div>`
          )
          .join("")}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p class="text-danger small mb-0">${err.message}</p>`;
  }
}
