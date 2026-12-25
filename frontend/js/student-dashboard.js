const user = requireAuth(["student"]);

if (user) {
  loadDashboard();
  checkAIStatus();
}

async function checkAIStatus() {
  try {
    const { live } = await api("/ai/status");
    document.getElementById("doubtStubNote").classList.toggle("d-none", live);
  } catch (err) {
    // If the status check fails for any reason, default to showing the note
    // (safer to under-promise than to claim AI is live when we're not sure).
  }
}

async function loadDashboard() {
  try {
    const data = await api("/dashboard/student");

    document.getElementById("statCourses").textContent = data.courses.length;
    document.getElementById("statScore").textContent = `${data.overallScore}%`;
    document.getElementById("statPending").textContent = data.pendingSubmissions;
    document.getElementById("statStreak").textContent = data.learningStreak;

    // Courses list
    const coursesList = document.getElementById("coursesList");
    coursesList.innerHTML = data.courses.length
      ? data.courses
          .map(
            (c) =>
              `<a href="course-detail.html?id=${c._id}" class="list-group-item list-group-item-action">
                <div class="fw-semibold">${c.title}</div>
                <div class="text-muted small">${c.description || "No description"}</div>
              </a>`
          )
          .join("")
      : `<p class="text-muted small">You haven't enrolled in any courses yet. <a href="courses.html">Browse courses</a>.</p>`;

    // Topics
    renderTopics("weakTopics", data.weakTopics, "topic-weak");
    renderTopics("recommendedTopics", data.recommendedTopics, "topic-recommend");

    // Chart
    renderChart(data.recentResults);
  } catch (err) {
    alert(err.message);
  }
}

function renderTopics(elId, topics, cssClass) {
  const el = document.getElementById(elId);
  if (!topics || topics.length === 0) {
    el.innerHTML = `<span class="text-muted small">None yet</span>`;
    return;
  }
  el.innerHTML = topics.map((t) => `<span class="topic-badge ${cssClass}">${t}</span>`).join("");
}

function renderChart(results) {
  const ctx = document.getElementById("scoreChart");
  const labels = results.map((r) => r.quiz?.title || "Quiz").reverse();
  const scores = results.map((r) => r.score).reverse();

  new Chart(ctx, {
    type: "line",
    data: {
      labels: labels.length ? labels : ["No attempts yet"],
      datasets: [
        {
          label: "Quiz Score (%)",
          data: scores.length ? scores : [0],
          borderColor: "#d98f1e",
          backgroundColor: "rgba(242,169,59,0.18)",
          tension: 0.3,
          fill: true,
        },
      ],
    },
    options: { scales: { y: { beginAtZero: true, max: 100 } } },
  });
}

async function askDoubt() {
  const question = document.getElementById("doubtInput").value.trim();
  if (!question) return;
  const answerBox = document.getElementById("doubtAnswer");
  answerBox.innerHTML = `<span class="text-muted small">Thinking...</span>`;
  try {
    const data = await api("/ai/doubt-solver", { method: "POST", body: { question } });
    answerBox.innerHTML = `
      <p class="small">${data.explanation}</p>
      <div class="small text-muted">Examples: ${data.examples.join(", ")}</div>
    `;
  } catch (err) {
    answerBox.innerHTML = `<span class="text-danger small">${err.message}</span>`;
  }
}
