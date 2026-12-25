const user = requireAuth(["faculty"]);

if (user) {
  loadDashboard();
}

async function loadDashboard() {
  try {
    const data = await api("/dashboard/faculty");

    document.getElementById("statCourses").textContent = data.totalCourses;
    document.getElementById("statStudents").textContent = data.totalStudents;
    document.getElementById("statQuizzes").textContent = data.totalQuizzes;
    document.getElementById("statPending").textContent = data.pendingEvaluations;

    const coursesList = document.getElementById("coursesList");
    coursesList.innerHTML = data.courses.length
      ? data.courses
          .map(
            (c) =>
              `<a href="course-detail.html?id=${c._id}" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-semibold">${c.title}</div>
                  <div class="text-muted small">${c.description || "No description"}</div>
                </div>
                <span class="badge bg-light text-dark">${c.students.length} students</span>
              </a>`
          )
          .join("")
      : `<p class="text-muted small">You haven't created any courses yet. Click "+ New Course" to get started.</p>`;
  } catch (err) {
    alert(err.message);
  }
}

document.getElementById("createCourseForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await api("/courses", {
      method: "POST",
      body: {
        title: document.getElementById("courseTitle").value,
        description: document.getElementById("courseDescription").value,
      },
    });
    window.location.reload();
  } catch (err) {
    alert(err.message);
  }
});
