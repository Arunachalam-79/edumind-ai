const user = requireAuth(["admin"]);

if (user) {
  loadDashboard();
}

async function loadDashboard() {
  try {
    const data = await api("/dashboard/admin");
    document.getElementById("statStudents").textContent = data.totalStudents;
    document.getElementById("statFaculty").textContent = data.totalFaculty;
    document.getElementById("statCourses").textContent = data.totalCourses;
    document.getElementById("statAvgScore").textContent = `${data.averageScore}%`;
    document.getElementById("statActiveUsers").textContent = data.activeUsers;

    const courses = await api("/courses");
    const coursesList = document.getElementById("coursesList");
    coursesList.innerHTML = courses.length
      ? courses
          .map(
            (c) =>
              `<div class="list-group-item">
                <div class="fw-semibold">${c.title}</div>
                <div class="text-muted small">Faculty: ${c.faculty?.name || "Unknown"}</div>
              </div>`
          )
          .join("")
      : `<p class="text-muted small">No courses created yet.</p>`;
  } catch (err) {
    alert(err.message);
  }
}
