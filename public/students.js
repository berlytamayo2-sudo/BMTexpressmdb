// ================= AUTH & SESSION STATE =================
const TOKEN_KEY = "bmt_auth_token";
let authToken = localStorage.getItem(TOKEN_KEY) || "";
let currentUser = null;
let activeSection = "students";

// Directory state
let students = [];
let studentSearchQuery = "";
let editingStudentId = null;
let studentBusy = false;

let teachers = [];
let teacherSearchQuery = "";
let editingTeacherId = null;
let teacherBusy = false;

// ================= DOM ELEMENTS =================
const authView = document.querySelector("#auth-view");
const dashboardView = document.querySelector("#dashboard-view");

// Auth elements
const tabLogin = document.querySelector("#tab-login");
const tabRegister = document.querySelector("#tab-register");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const authMessage = document.querySelector("#auth-message");
const loginSubmit = document.querySelector("#login-submit");
const registerSubmit = document.querySelector("#register-submit");
const regRoleInput = document.querySelector("#reg-role");
const regStudentFields = document.querySelector("#reg-student-fields");
const regTeacherFields = document.querySelector("#reg-teacher-fields");
const roleCards = document.querySelectorAll(".role-card");

// Dashboard nav & stats
const navTabs = document.querySelectorAll(".nav-tab");
const navStudentCount = document.querySelector("#nav-student-count");
const navTeacherCount = document.querySelector("#nav-teacher-count");
const statStudents = document.querySelector("#stat-students");
const statTeachers = document.querySelector("#stat-teachers");
const statRole = document.querySelector("#stat-role");
const statEmail = document.querySelector("#stat-email");
const userAvatar = document.querySelector("#user-avatar");
const userNameEl = document.querySelector("#user-name");
const userRoleBadge = document.querySelector("#user-role-badge");
const welcomeHeading = document.querySelector("#welcome-heading");
const logoutButton = document.querySelector("#logout-button");

// Student elements
const studentsPanel = document.querySelector("#students-panel");
const studentForm = document.querySelector("#student-form");
const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const courseInput = document.querySelector("#course");
const yearLevelInput = document.querySelector("#yearLevel");
const studentList = document.querySelector("#student-list");
const studentMessage = document.querySelector("#message");
const saveButton = document.querySelector("#save-button");
const cancelButton = document.querySelector("#cancel-button");
const studentModePill = document.querySelector("#student-mode-pill");
const studentSearchInput = document.querySelector("#student-search");
const studentClearSearch = document.querySelector("#student-clear-search");

// Teacher elements
const teachersPanel = document.querySelector("#teachers-panel");
const teacherForm = document.querySelector("#teacher-form");
const teacherNameInput = document.querySelector("#teacher-name");
const teacherEmailInput = document.querySelector("#teacher-email");
const teacherDeptInput = document.querySelector("#teacher-department");
const teacherSubjectInput = document.querySelector("#teacher-subject");
const teacherList = document.querySelector("#teacher-list");
const teacherMessage = document.querySelector("#teacher-message");
const teacherSaveButton = document.querySelector("#teacher-save-button");
const teacherCancelButton = document.querySelector("#teacher-cancel-button");
const teacherModePill = document.querySelector("#teacher-mode-pill");
const teacherSearchInput = document.querySelector("#teacher-search");
const teacherClearSearch = document.querySelector("#teacher-clear-search");

// ================= HELPERS =================
function getInitials(fullName = "") {
    const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function setBanner(el, text, variant = "info") {
    if (!text) {
        el.hidden = true;
        return;
    }
    el.hidden = false;
    el.textContent = text;
    el.classList.remove("error", "success");
    if (variant === "error") el.classList.add("error");
    if (variant === "success") el.classList.add("success");
}

async function request(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
    }
    const response = await fetch(url, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || data.error || "Request failed. Please try again.");
    }
    return data;
}

// ================= AUTH UI LOGIC =================
function switchAuthTab(mode) {
    const isRegister = mode === "register";
    tabLogin.classList.toggle("active", !isRegister);
    tabLogin.setAttribute("aria-selected", String(!isRegister));
    tabRegister.classList.toggle("active", isRegister);
    tabRegister.setAttribute("aria-selected", String(isRegister));
    loginForm.hidden = isRegister;
    registerForm.hidden = !isRegister;
    setBanner(authMessage, "");
}

function selectRegisterRole(role) {
    const isTeacher = role === "teacher";
    regRoleInput.value = role;

    roleCards.forEach((card) => {
        const selected = card.dataset.role === role;
        card.classList.toggle("active", selected);
        card.setAttribute("aria-pressed", String(selected));
    });

    regStudentFields.hidden = isTeacher;
    regTeacherFields.hidden = !isTeacher;

    document.querySelector("#reg-course").required = !isTeacher;
    document.querySelector("#reg-yearLevel").required = !isTeacher;
    document.querySelector("#reg-department").required = isTeacher;
    document.querySelector("#reg-subject").required = isTeacher;

    registerSubmit.textContent = isTeacher ? "Register as Teacher" : "Register as Student";
}

function showAuthView() {
    authView.hidden = false;
    dashboardView.hidden = true;
}

async function enterDashboard(user) {
    currentUser = user;
    authView.hidden = true;
    dashboardView.hidden = false;

    const firstName = user.name.trim().split(/\s+/)[0] || user.name;
    welcomeHeading.innerHTML = `Welcome, ${escapeHtml(firstName)}<span>.</span>`;
    userAvatar.textContent = getInitials(user.name);
    userNameEl.textContent = user.name;
    userRoleBadge.textContent = user.role === "teacher" ? "Teacher" : "Student";
    statRole.textContent = user.role === "teacher" ? "Teacher" : "Student";
    statEmail.textContent = user.email;

    // Default tab matches the signed-in user's role so teachers immediately see Teachers, students see Students
    switchDashboardSection(user.role === "teacher" ? "teachers" : "students");

    await Promise.all([loadStudents(), loadTeachers()]);
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function signOut() {
    authToken = "";
    currentUser = null;
    localStorage.removeItem(TOKEN_KEY);
    loginForm.reset();
    registerForm.reset();
    selectRegisterRole("student");
    switchAuthTab("login");
    showAuthView();
    setBanner(authMessage, "You have been signed out.", "info");
}

// Auth event listeners
tabLogin.addEventListener("click", () => switchAuthTab("login"));
tabRegister.addEventListener("click", () => switchAuthTab("register"));
document.querySelector("#switch-to-register").addEventListener("click", () => switchAuthTab("register"));
document.querySelector("#switch-to-login").addEventListener("click", () => switchAuthTab("login"));

roleCards.forEach((card) => {
    card.addEventListener("click", () => selectRegisterRole(card.dataset.role));
});

document.querySelectorAll(".toggle-password").forEach((btn) => {
    btn.addEventListener("click", () => {
        const input = document.getElementById(btn.dataset.target);
        const showing = input.type === "text";
        input.type = showing ? "password" : "text";
        btn.textContent = showing ? "Show" : "Hide";
    });
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#login-email").value.trim();
    const password = document.querySelector("#login-password").value;

    loginSubmit.disabled = true;
    setBanner(authMessage, "Signing in…", "info");

    try {
        const result = await request("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        authToken = result.token;
        localStorage.setItem(TOKEN_KEY, authToken);
        setBanner(authMessage, "");
        await enterDashboard(result.user);
    } catch (error) {
        setBanner(authMessage, error.message, "error");
    } finally {
        loginSubmit.disabled = false;
    }
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const role = regRoleInput.value;
    const payload = {
        role,
        name: document.querySelector("#reg-name").value.trim(),
        email: document.querySelector("#reg-email").value.trim(),
        password: document.querySelector("#reg-password").value
    };

    if (role === "student") {
        payload.course = document.querySelector("#reg-course").value.trim();
        payload.yearLevel = Number(document.querySelector("#reg-yearLevel").value);
    } else {
        payload.department = document.querySelector("#reg-department").value.trim();
        payload.subject = document.querySelector("#reg-subject").value.trim();
    }

    registerSubmit.disabled = true;
    setBanner(authMessage, "Creating your account…", "info");

    try {
        const result = await request("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        authToken = result.token;
        localStorage.setItem(TOKEN_KEY, authToken);
        setBanner(authMessage, "");
        await enterDashboard(result.user);
        const banner = role === "teacher" ? teacherMessage : studentMessage;
        setBanner(banner, `${result.message}! Welcome to BMTexpress.`, "success");
    } catch (error) {
        setBanner(authMessage, error.message, "error");
    } finally {
        registerSubmit.disabled = false;
    }
});

logoutButton.addEventListener("click", signOut);

// ================= DASHBOARD NAVIGATION =================
function switchDashboardSection(section) {
    activeSection = section;
    const isStudents = section === "students";
    studentsPanel.hidden = !isStudents;
    teachersPanel.hidden = isStudents;

    navTabs.forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.section === section);
    });
}

navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchDashboardSection(tab.dataset.section));
});

document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchDashboardSection(btn.dataset.jump));
});

// ================= STUDENTS CRUD =================
function resetStudentForm() {
    editingStudentId = null;
    studentForm.reset();
    document.querySelector("#form-title").textContent = "Add a student";
    saveButton.textContent = "Add Student";
    cancelButton.hidden = true;
    studentModePill.textContent = "New Record";
    studentModePill.classList.remove("editing");
}

function setStudentBusy(value) {
    studentBusy = value;
    studentsPanel.querySelectorAll("button, input").forEach((el) => {
        el.disabled = value;
    });
}

async function loadStudents() {
    try {
        const result = await request("/api/students");
        students = result.data || [];
        renderStudents();
        if (studentMessage.textContent === "Loading students…") {
            setBanner(studentMessage, "Ready to manage student records.", "info");
        }
    } catch (error) {
        setBanner(studentMessage, error.message, "error");
    }
}

function renderStudents() {
    const query = studentSearchQuery;
    const matches = students.filter((student) =>
        [student.name, student.email, student.course, student.yearLevel]
            .some((val) => String(val ?? "").toLowerCase().includes(query))
    );

    navStudentCount.textContent = students.length;
    statStudents.textContent = students.length;
    document.querySelector("#student-count").textContent = query
        ? `${matches.length} of ${students.length} students`
        : `${students.length} ${students.length === 1 ? "student" : "students"}`;
    studentClearSearch.hidden = !query;

    studentList.replaceChildren();
    const emptyState = document.querySelector("#empty-state");
    emptyState.hidden = matches.length > 0;
    emptyState.textContent =
        students.length === 0
            ? "No students yet. Add your first student using the form above."
            : "No students match your search. Try a different name, email, course, or year level.";

    for (const student of matches) {
        const row = document.createElement("tr");

        // Name cell with avatar
        const nameTd = document.createElement("td");
        const nameWrap = document.createElement("div");
        nameWrap.className = "name-cell";
        const avatar = document.createElement("span");
        avatar.className = "row-avatar";
        avatar.textContent = getInitials(student.name);
        const nameSpan = document.createElement("span");
        nameSpan.textContent = student.name;
        nameWrap.append(avatar, nameSpan);
        nameTd.append(nameWrap);

        const emailTd = document.createElement("td");
        emailTd.textContent = student.email;

        const courseTd = document.createElement("td");
        courseTd.textContent = student.course;

        const yearTd = document.createElement("td");
        const yearPill = document.createElement("span");
        yearPill.className = "pill-tag";
        yearPill.textContent = `Year ${student.yearLevel}`;
        yearTd.append(yearPill);

        const actionsTd = document.createElement("td");
        actionsTd.className = "actions-cell";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.textContent = "Edit";
        editBtn.className = "edit-button";
        editBtn.setAttribute("aria-label", `Edit ${student.name}`);
        editBtn.disabled = studentBusy;
        editBtn.addEventListener("click", () => editStudent(student));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-button";
        deleteBtn.setAttribute("aria-label", `Delete ${student.name}`);
        deleteBtn.disabled = studentBusy;
        deleteBtn.addEventListener("click", () => deleteStudent(student));

        actionsTd.append(editBtn, deleteBtn);
        row.append(nameTd, emailTd, courseTd, yearTd, actionsTd);
        studentList.append(row);
    }
}

async function editStudent(student) {
    if (studentBusy) return;
    setStudentBusy(true);
    try {
        const result = await request(`/api/students/${student._id}`);
        const current = result.data;
        editingStudentId = current._id;
        nameInput.value = current.name;
        emailInput.value = current.email || "";
        courseInput.value = current.course;
        yearLevelInput.value = current.yearLevel || "";
        document.querySelector("#form-title").textContent = "Edit student";
        saveButton.textContent = "Update Student";
        cancelButton.hidden = false;
        studentModePill.textContent = "Editing Mode";
        studentModePill.classList.add("editing");
        setBanner(studentMessage, `Editing ${current.name}. Update the fields and save your changes.`, "info");
    } catch (error) {
        setBanner(studentMessage, error.message, "error");
    } finally {
        setStudentBusy(false);
    }
    nameInput.focus();
}

async function deleteStudent(student) {
    if (studentBusy || !window.confirm(`Delete student "${student.name}"?`)) return;
    setStudentBusy(true);
    try {
        const result = await request(`/api/students/${student._id}`, { method: "DELETE" });
        if (editingStudentId === student._id) resetStudentForm();
        setBanner(studentMessage, result.message, "success");
        await loadStudents();
    } catch (error) {
        setBanner(studentMessage, error.message, "error");
    } finally {
        setStudentBusy(false);
    }
}

studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (studentBusy) return;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const course = courseInput.value.trim();
    const yearLevel = Number(yearLevelInput.value);

    if (!name || !email || !course || !yearLevel) {
        setBanner(studentMessage, "Name, email, course, and year level are required.", "error");
        return;
    }

    setStudentBusy(true);
    try {
        const isEdit = editingStudentId !== null;
        const url = isEdit ? `/api/students/${editingStudentId}` : "/api/students";
        const method = isEdit ? "PUT" : "POST";

        const result = await request(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, course, yearLevel })
        });
        resetStudentForm();
        setBanner(studentMessage, result.message, "success");
        await loadStudents();
    } catch (error) {
        setBanner(studentMessage, error.message, "error");
    } finally {
        setStudentBusy(false);
    }
});

cancelButton.addEventListener("click", () => {
    resetStudentForm();
    setBanner(studentMessage, "Edit cancelled. You can add a new student.", "info");
});

document.querySelector("#student-search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    studentSearchQuery = studentSearchInput.value.trim().toLowerCase();
    renderStudents();
});

studentSearchInput.addEventListener("input", () => {
    studentSearchQuery = studentSearchInput.value.trim().toLowerCase();
    renderStudents();
});

studentClearSearch.addEventListener("click", () => {
    studentSearchInput.value = "";
    studentSearchQuery = "";
    renderStudents();
});

// ================= TEACHERS CRUD =================
function resetTeacherForm() {
    editingTeacherId = null;
    teacherForm.reset();
    document.querySelector("#teacher-form-title").textContent = "Add a teacher";
    teacherSaveButton.textContent = "Add Teacher";
    teacherCancelButton.hidden = true;
    teacherModePill.textContent = "New Record";
    teacherModePill.classList.remove("editing");
}

function setTeacherBusy(value) {
    teacherBusy = value;
    teachersPanel.querySelectorAll("button, input").forEach((el) => {
        el.disabled = value;
    });
}

async function loadTeachers() {
    try {
        const result = await request("/api/teachers");
        teachers = result.data || [];
        renderTeachers();
        if (teacherMessage.textContent === "Loading teachers…") {
            setBanner(teacherMessage, "Ready to manage teacher records.", "info");
        }
    } catch (error) {
        setBanner(teacherMessage, error.message, "error");
    }
}

function renderTeachers() {
    const query = teacherSearchQuery;
    const matches = teachers.filter((teacher) =>
        [teacher.name, teacher.email, teacher.department, teacher.subject]
            .some((val) => String(val ?? "").toLowerCase().includes(query))
    );

    navTeacherCount.textContent = teachers.length;
    statTeachers.textContent = teachers.length;
    document.querySelector("#teacher-count").textContent = query
        ? `${matches.length} of ${teachers.length} teachers`
        : `${teachers.length} ${teachers.length === 1 ? "teacher" : "teachers"}`;
    teacherClearSearch.hidden = !query;

    teacherList.replaceChildren();
    const emptyState = document.querySelector("#teacher-empty-state");
    emptyState.hidden = matches.length > 0;
    emptyState.textContent =
        teachers.length === 0
            ? "No teachers yet. Add your first teacher using the form above."
            : "No teachers match your search. Try a different name, email, department, or subject.";

    for (const teacher of matches) {
        const row = document.createElement("tr");

        const nameTd = document.createElement("td");
        const nameWrap = document.createElement("div");
        nameWrap.className = "name-cell";
        const avatar = document.createElement("span");
        avatar.className = "row-avatar teacher-avatar";
        avatar.textContent = getInitials(teacher.name);
        const nameSpan = document.createElement("span");
        nameSpan.textContent = teacher.name;
        nameWrap.append(avatar, nameSpan);
        nameTd.append(nameWrap);

        const emailTd = document.createElement("td");
        emailTd.textContent = teacher.email;

        const deptTd = document.createElement("td");
        const deptPill = document.createElement("span");
        deptPill.className = "pill-tag dept-tag";
        deptPill.textContent = teacher.department;
        deptTd.append(deptPill);

        const subjectTd = document.createElement("td");
        subjectTd.textContent = teacher.subject;

        const actionsTd = document.createElement("td");
        actionsTd.className = "actions-cell";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.textContent = "Edit";
        editBtn.className = "edit-button";
        editBtn.setAttribute("aria-label", `Edit ${teacher.name}`);
        editBtn.disabled = teacherBusy;
        editBtn.addEventListener("click", () => editTeacher(teacher));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-button";
        deleteBtn.setAttribute("aria-label", `Delete ${teacher.name}`);
        deleteBtn.disabled = teacherBusy;
        deleteBtn.addEventListener("click", () => deleteTeacher(teacher));

        actionsTd.append(editBtn, deleteBtn);
        row.append(nameTd, emailTd, deptTd, subjectTd, actionsTd);
        teacherList.append(row);
    }
}

async function editTeacher(teacher) {
    if (teacherBusy) return;
    setTeacherBusy(true);
    try {
        const result = await request(`/api/teachers/${teacher._id}`);
        const current = result.data;
        editingTeacherId = current._id;
        teacherNameInput.value = current.name;
        teacherEmailInput.value = current.email || "";
        teacherDeptInput.value = current.department;
        teacherSubjectInput.value = current.subject;
        document.querySelector("#teacher-form-title").textContent = "Edit teacher";
        teacherSaveButton.textContent = "Update Teacher";
        teacherCancelButton.hidden = false;
        teacherModePill.textContent = "Editing Mode";
        teacherModePill.classList.add("editing");
        setBanner(teacherMessage, `Editing ${current.name}. Update the fields and save your changes.`, "info");
    } catch (error) {
        setBanner(teacherMessage, error.message, "error");
    } finally {
        setTeacherBusy(false);
    }
    teacherNameInput.focus();
}

async function deleteTeacher(teacher) {
    if (teacherBusy || !window.confirm(`Delete teacher "${teacher.name}"?`)) return;
    setTeacherBusy(true);
    try {
        const result = await request(`/api/teachers/${teacher._id}`, { method: "DELETE" });
        if (editingTeacherId === teacher._id) resetTeacherForm();
        setBanner(teacherMessage, result.message, "success");
        await loadTeachers();
    } catch (error) {
        setBanner(teacherMessage, error.message, "error");
    } finally {
        setTeacherBusy(false);
    }
}

teacherForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (teacherBusy) return;

    const name = teacherNameInput.value.trim();
    const email = teacherEmailInput.value.trim();
    const department = teacherDeptInput.value.trim();
    const subject = teacherSubjectInput.value.trim();

    if (!name || !email || !department || !subject) {
        setBanner(teacherMessage, "Name, email, department, and subject are required.", "error");
        return;
    }

    setTeacherBusy(true);
    try {
        const isEdit = editingTeacherId !== null;
        const url = isEdit ? `/api/teachers/${editingTeacherId}` : "/api/teachers";
        const method = isEdit ? "PUT" : "POST";

        const result = await request(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, department, subject })
        });
        resetTeacherForm();
        setBanner(teacherMessage, result.message, "success");
        await loadTeachers();
    } catch (error) {
        setBanner(teacherMessage, error.message, "error");
    } finally {
        setTeacherBusy(false);
    }
});

teacherCancelButton.addEventListener("click", () => {
    resetTeacherForm();
    setBanner(teacherMessage, "Edit cancelled. You can add a new teacher.", "info");
});

document.querySelector("#teacher-search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    teacherSearchQuery = teacherSearchInput.value.trim().toLowerCase();
    renderTeachers();
});

teacherSearchInput.addEventListener("input", () => {
    teacherSearchQuery = teacherSearchInput.value.trim().toLowerCase();
    renderTeachers();
});

teacherClearSearch.addEventListener("click", () => {
    teacherSearchInput.value = "";
    teacherSearchQuery = "";
    renderTeachers();
});

// ================= BOOTSTRAP SESSION =================
async function initApp() {
    selectRegisterRole("student");
    if (!authToken) {
        showAuthView();
        return;
    }
    try {
        const result = await request("/api/auth/me");
        await enterDashboard(result.user);
    } catch {
        authToken = "";
        localStorage.removeItem(TOKEN_KEY);
        showAuthView();
    }
}

initApp();
