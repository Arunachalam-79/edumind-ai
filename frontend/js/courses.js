const user = requireAuth();

loadCourses();

async function loadCourses() {
  try {
    const courses = await api("/courses");
    const grid = document.getElementById("coursesGrid");
    grid.innerHTML = courses.length
      ? courses
          .map(
            (c) => `
        <div class="col-md-4">
          <div class="section-card h-100 d-flex flex-column">
            <h6 class="fw-bold">${c.title}</h6>
            <p class="text-muted small flex-grow-1">${c.description || "No description provided."}</p>
            <p class="small text-muted mb-2">Faculty: ${c.faculty?.name || "Unknown"}</p>
            <div class="d-flex gap-2">
              <a href="course-detail.html?id=${c._id}" class="btn btn-outline-secondary btn-sm">View</a>
              ${
                user.role === "student"
                  ? `<button class="btn btn-brand btn-sm" onclick="enroll('${c._id}')">Enroll</button>`
                  : ""
              }
            </div>
          </div>
        </div>`
          )
          .join("")
      : `<p class="text-muted">No courses available yet.</p>`;
  } catch (err) {
    alert(err.message);
  }
}

async function enroll(courseId) {
  try {
    await api(`/courses/${courseId}/enroll`, { method: "POST" });
    alert("Enrolled successfully!");
  } catch (err) {
    alert(err.message);
  }
}
