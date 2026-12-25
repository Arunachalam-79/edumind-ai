const user = requireAuth(["student"]);

const params = new URLSearchParams(window.location.search);
const quizId = params.get("id");
if (!quizId) window.location.href = "student-dashboard.html";

let quiz = null;
const startTime = Date.now();

loadQuiz();

async function loadQuiz() {
  try {
    quiz = await api(`/quizzes/${quizId}`);
    document.getElementById("quizTitle").textContent = quiz.title;
    renderQuestions();
  } catch (err) {
    alert(err.message);
  }
}

function renderQuestions() {
  const form = document.getElementById("quizForm");
  form.innerHTML = quiz.questions
    .map((q, idx) => {
      let inputHtml = "";
      if (q.type === "mcq" || q.type === "true_false") {
        inputHtml = q.options
          .map(
            (opt) => `
          <div class="form-check">
            <input class="form-check-input" type="radio" name="q-${q._id}" value="${opt}" id="q-${q._id}-${opt}">
            <label class="form-check-label" for="q-${q._id}-${opt}">${opt}</label>
          </div>`
          )
          .join("");
      } else {
        inputHtml = `<input type="text" class="form-control" name="q-${q._id}" placeholder="Your answer" />`;
      }

      return `
        <div class="section-card">
          <p class="fw-semibold">${idx + 1}. ${q.question} <span class="badge bg-light text-dark">${q.topic}</span></p>
          ${inputHtml}
        </div>`;
    })
    .join("");
}

async function submitQuiz() {
  const answers = quiz.questions.map((q) => {
    let givenAnswer = "";
    const radios = document.getElementsByName(`q-${q._id}`);
    if (radios.length && radios[0].type === "radio") {
      const checked = Array.from(radios).find((r) => r.checked);
      givenAnswer = checked ? checked.value : "";
    } else if (radios.length) {
      givenAnswer = radios[0].value;
    }
    return { questionId: q._id, givenAnswer };
  });

  const timeTakenSeconds = Math.round((Date.now() - startTime) / 1000);

  try {
    const data = await api(`/quizzes/${quizId}/attempt`, {
      method: "POST",
      body: { answers, timeTakenSeconds },
    });

    document.getElementById("submitBtn").classList.add("d-none");
    const resultBox = document.getElementById("resultBox");
    resultBox.classList.remove("d-none");
    resultBox.innerHTML = `
      <h5 class="fw-bold">Your Score: ${data.result.score}%</h5>
      <p class="text-muted small">${data.result.correctCount} / ${data.result.totalQuestions} correct</p>
      <div class="mb-2">
        <div class="small text-muted mb-1">Weak Topics</div>
        ${data.weakTopics.length ? data.weakTopics.map((t) => `<span class="topic-badge topic-weak">${t}</span>`).join("") : `<span class="text-muted small">None</span>`}
      </div>
      <div class="mb-2">
        <div class="small text-muted mb-1">Strong Topics</div>
        ${data.strongTopics.length ? data.strongTopics.map((t) => `<span class="topic-badge topic-strong">${t}</span>`).join("") : `<span class="text-muted small">None</span>`}
      </div>
      <div class="mb-3">
        <div class="small text-muted mb-1">AI Recommends Next</div>
        ${data.recommendedTopics.length ? data.recommendedTopics.map((t) => `<span class="topic-badge topic-recommend">${t}</span>`).join("") : `<span class="text-muted small">None</span>`}
      </div>
      <a href="student-dashboard.html" class="btn btn-brand btn-sm mb-2">Back to Dashboard</a>
      <button class="btn btn-outline-secondary btn-sm mb-2" onclick="generateFreshQuiz(event)">🔄 Try a Fresh AI Quiz</button>
      ${
        data.result.score >= 70
          ? `<button class="btn btn-outline-secondary btn-sm mb-2" id="claimCertBtn" onclick="claimCertificate('${data.result._id}', this)">🎓 Claim Certificate</button>`
          : ""
      }
    `;
    renderBreakdown(data.breakdown);
    window.scrollTo({ top: resultBox.offsetTop - 20, behavior: "smooth" });
  } catch (err) {
    alert(err.message);
  }
}

function renderBreakdown(breakdown) {
  const container = document.getElementById("breakdownBox");
  if (!container || !breakdown) return;

  container.innerHTML = `
    <h6 class="fw-bold mt-4 mb-3">Answer Review</h6>
    ${breakdown
      .map((q, idx) => {
        const isLong = q.type === "long";
        const stateClass = isLong ? "" : q.isCorrect ? "border-success" : "border-danger";
        const icon = isLong ? "📝" : q.isCorrect ? "✅" : "❌";
        return `
        <div class="section-card ${stateClass}" style="border-width: 1.5px;">
          <p class="fw-semibold mb-1">${icon} ${idx + 1}. ${q.question} <span class="badge bg-light text-dark">${q.topic}</span></p>
          <p class="small mb-1"><strong>Your answer:</strong> ${q.givenAnswer || "<em>No answer given</em>"}</p>
          ${
            isLong
              ? `<p class="small text-muted mb-0">Long-answer questions are reviewed manually by faculty, not auto-graded.</p>`
              : !q.isCorrect
              ? `<p class="small mb-1"><strong>Correct answer:</strong> ${q.correctAnswer}</p>`
              : ""
          }
          ${q.explanation && !isLong ? `<p class="small text-muted mb-0">${q.explanation}</p>` : ""}
        </div>`;
      })
      .join("")}
  `;
}

async function claimCertificate(quizResultId, btn) {
  btn.textContent = "Generating...";
  btn.disabled = true;
  try {
    const cert = await api(`/certificates/quiz/${quizResultId}`, { method: "POST" });
    btn.textContent = "✅ Certificate Ready";
    btn.onclick = () => window.open(cert.fileUrl, "_blank");
    btn.disabled = false;
  } catch (err) {
    alert(err.message);
    btn.textContent = "🎓 Claim Certificate";
    btn.disabled = false;
  }
}

async function generateFreshQuiz(clickEvent) {
  try {
    const btn = clickEvent?.target;
    if (btn) btn.textContent = "Generating...";
    const newQuiz = await api("/quizzes/generate-ai", {
      method: "POST",
      body: { course: quiz.course, topic: quiz.title.replace(/ - AI Generated Quiz$/, "") },
    });
    window.location.href = `quiz-attempt.html?id=${newQuiz._id}`;
  } catch (err) {
    alert(err.message);
  }
}
