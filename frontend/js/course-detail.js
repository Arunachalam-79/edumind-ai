const user = requireAuth();

const params = new URLSearchParams(window.location.search);
const courseId = params.get("id");
if (!courseId) window.location.href = "courses.html";

if (user.role === "faculty" || user.role === "admin") {
  document.getElementById("facultyUploadTrigger").classList.remove("d-none");
  document.getElementById("facultyQuizTrigger").classList.remove("d-none");
  document.getElementById("facultyAssignmentTrigger").classList.remove("d-none");
  document.getElementById("facultyAnnouncementTrigger").classList.remove("d-none");
  document.getElementById("freshQuizHint").classList.add("d-none");
}
if (user.role === "student") {
  document.getElementById("studentFreshQuizTrigger").classList.remove("d-none");
  document.getElementById("courseCertificateCard").style.display = "block";
}

loadCourse();
loadMaterials();
loadQuizzes();
loadAssignments();
loadAnnouncements();
checkAIStatus();

async function loadAnnouncements() {
  try {
    const announcements = await api(`/announcements/course/${courseId}`);
    const list = document.getElementById("announcementsList");
    list.innerHTML = announcements.length
      ? announcements
          .map(
            (a) => `
        <div class="list-group-item">
          <div class="fw-semibold">${a.title}</div>
          <div class="small">${a.message}</div>
          <div class="text-muted" style="font-size:0.75rem;">${a.postedBy?.name || "Faculty"} · ${new Date(a.createdAt).toLocaleDateString()}</div>
        </div>`
          )
          .join("")
      : `<p class="text-muted small mb-0">No announcements yet.</p>`;
  } catch (err) {
    console.error(err);
  }
}

document.getElementById("postAnnouncementForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/announcements", {
      method: "POST",
      body: {
        course: courseId,
        title: document.getElementById("announcementTitle").value,
        message: document.getElementById("announcementMessage").value,
      },
    });
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
});

async function claimCourseCertificate(btn) {
  btn.textContent = "Generating...";
  btn.disabled = true;
  try {
    const cert = await api(`/certificates/course/${courseId}`, { method: "POST" });
    btn.textContent = "✅ Download Certificate";
    btn.onclick = () => window.open(cert.fileUrl, "_blank");
    btn.disabled = false;
  } catch (err) {
    alert(err.message);
    btn.textContent = "Claim Course Certificate";
    btn.disabled = false;
  }
}

async function checkAIStatus() {
  try {
    const { live } = await api("/ai/status");
    document.getElementById("summarizeStubNote").classList.toggle("d-none", live);
    if (user.role === "faculty" || user.role === "admin") {
      document.getElementById("quizStubNote").classList.toggle("d-none", live);
    }
  } catch (err) {
    // Default to showing the notes if the status check itself fails
  }
}

async function loadCourse() {
  try {
    const course = await api(`/courses/${courseId}`);
    document.getElementById("courseTitle").textContent = course.title;
    document.getElementById("courseDescription").textContent = course.description || "No description provided.";
  } catch (err) {
    alert(err.message);
  }
}

async function loadMaterials() {
  try {
    const materials = await api(`/materials/${courseId}`);
    const list = document.getElementById("materialsList");
    list.innerHTML = materials.length
      ? materials
          .map(
            (m) => `
        <div class="list-group-item">
          <div class="d-flex justify-content-between">
            <a href="${m.fileUrl}" target="_blank" class="fw-semibold text-decoration-none">${m.title}</a>
            <span class="badge bg-light text-dark">${m.fileType}</span>
          </div>
          ${m.aiSummary ? `<div class="small text-muted mt-1">${m.aiSummary}</div>` : ""}
        </div>`
          )
          .join("")
      : `<p class="text-muted small">No materials uploaded yet.</p>`;
  } catch (err) {
    console.error(err);
  }
}

async function loadQuizzes() {
  try {
    const quizzes = await api(`/quizzes/course/${courseId}`);
    const list = document.getElementById("quizzesList");
    list.innerHTML = quizzes.length
      ? quizzes
          .map(
            (q) => `
        <div class="list-group-item d-flex justify-content-between align-items-center">
          <div>
            <div class="fw-semibold">${q.title} ${q.generatedByAI ? "🤖" : ""}</div>
            <div class="small text-muted">${q.questions.length} questions</div>
          </div>
          ${
            user.role === "student"
              ? `<a href="quiz-attempt.html?id=${q._id}" class="btn btn-brand btn-sm">Attempt</a>`
              : ""
          }
        </div>`
          )
          .join("")
      : `<p class="text-muted small">No quizzes yet.</p>`;
  } catch (err) {
    console.error(err);
  }
}

async function loadAssignments() {
  try {
    const assignments = await api(`/assignments/course/${courseId}`);
    const list = document.getElementById("assignmentsList");
    list.innerHTML = assignments.length
      ? assignments
          .map(
            (a) => `
        <div class="list-group-item">
          <div class="d-flex justify-content-between">
            <div class="fw-semibold">${a.title}</div>
            <span class="small text-muted">Due ${new Date(a.dueDate).toLocaleDateString()}</span>
          </div>
          <div class="small text-muted">${a.description || ""}</div>
          ${
            user.role === "student"
              ? `<div class="mt-2">
                  <input type="file" class="form-control form-control-sm d-inline-block w-auto" id="submitFile-${a._id}" />
                  <button class="btn btn-outline-secondary btn-sm" onclick="submitAssignment('${a._id}')">Submit</button>
                </div>`
              : ""
          }
        </div>`
          )
          .join("")
      : `<p class="text-muted small">No assignments yet.</p>`;
  } catch (err) {
    console.error(err);
  }
}

// ---- Faculty: upload material ----
document.getElementById("uploadMaterialForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData();
  formData.append("title", document.getElementById("materialTitle").value);
  formData.append("file", document.getElementById("materialFile").files[0]);
  try {
    await api(`/materials/${courseId}`, { method: "POST", body: formData, isFormData: true });
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
});

// ---- Faculty: create assignment ----
document.getElementById("createAssignmentForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const formData = new FormData();
  formData.append("course", courseId);
  formData.append("title", document.getElementById("assignmentTitle").value);
  formData.append("description", document.getElementById("assignmentDescription").value);
  formData.append("dueDate", document.getElementById("assignmentDueDate").value);
  const file = document.getElementById("assignmentFile").files[0];
  if (file) formData.append("file", file);
  try {
    await api(`/assignments`, { method: "POST", body: formData, isFormData: true });
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
});

// ---- Student: submit assignment ----
async function submitAssignment(assignmentId) {
  const fileInput = document.getElementById(`submitFile-${assignmentId}`);
  if (!fileInput.files[0]) return alert("Choose a file first");
  const formData = new FormData();
  formData.append("file", fileInput.files[0]);
  try {
    await api(`/assignments/${assignmentId}/submit`, { method: "POST", body: formData, isFormData: true });
    alert("Submitted successfully!");
  } catch (err) {
    alert(err.message);
  }
}

// ---- Faculty: generate AI quiz ----
async function generateAIQuiz() {
  const topic = prompt("What topic should the AI quiz cover? (e.g. Cloud Computing)");
  if (!topic) return;
  try {
    await api("/quizzes/generate-ai", { method: "POST", body: { course: courseId, topic } });
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
}

// ---- Student: generate a brand-new AI quiz and jump straight into it ----
async function generateFreshCourseQuiz() {
  const topic = document.getElementById("courseTitle").textContent.trim() || "General";
  try {
    const quiz = await api("/quizzes/generate-ai", { method: "POST", body: { course: courseId, topic } });
    window.location.href = `quiz-attempt.html?id=${quiz._id}`;
  } catch (err) {
    alert(err.message);
  }
}

// ---- AI summarizer ----
async function summarize() {
  const text = document.getElementById("summarizeInput").value.trim();
  if (!text) return alert("Paste some text first");
  const out = document.getElementById("summaryOutput");
  out.innerHTML = `<span class="text-muted small">Generating summary...</span>`;
  try {
    const summary = await api("/ai/summarize", { method: "POST", body: { text, title: "Pasted Notes" } });
    out.innerHTML = `
      <p class="small fw-semibold">Short Notes</p>
      <p class="small">${summary.shortNotes}</p>
      <p class="small fw-semibold">Key Points</p>
      <ul class="small">${summary.keyPoints.map((k) => `<li>${k}</li>`).join("")}</ul>
    `;
  } catch (err) {
    out.innerHTML = `<span class="text-danger small">${err.message}</span>`;
  }
}
