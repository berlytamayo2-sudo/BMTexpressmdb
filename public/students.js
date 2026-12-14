// ================= AUTH & SESSION STATE =================
const TOKEN_KEY = "bmt_auth_token";
let authToken = localStorage.getItem(TOKEN_KEY) || "";
let currentUser = null;
let activeSection = "students";

// Directory state
let students = [];
let studentSearchQuery = "";
let editingStudentId = null;

let teachers = [];
let teacherSearchQuery = "";
let editingTeacherId = null;

let pendingDelete = null; // { type: 'student'|'teacher', record }
let viewedRecord = null;  // { type: 'student'|'teacher', record }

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

// Dashboard header, nav & stats
const navTabs = document.querySelectorAll(".nav-tab");
const navStudentCount = document.querySelector("#nav-student-count");
const navTeacherCount = document.querySelector("#nav-teacher-count");
const statStudents = document.querySelector("#stat-students");
const statTeachers = document.querySelector("#stat-teachers");
const statDepartments = document.querySelector("#stat-departments");
const statRole = document.querySelector("#stat-role");
const statEmail = document.querySelector("#stat-email");
const userAvatar = document.querySelector("#user-avatar");
const userNameEl = document.querySelector("#user-name");
const userRoleBadge = document.querySelector("#user-role-badge");
const sectionEyebrow = document.querySelector("#section-eyebrow");
const sectionHeading = document.querySelector("#section-heading");
const sectionIntro = document.querySelector("#section-intro");
const btnOpenAdd = document.querySelector("#btn-open-add");
const btnRefresh = document.querySelector("#btn-refresh");
const btnExportCsv = document.querySelector("#btn-export-csv");
const logoutButton = document.querySelector("#logout-button");

// Student elements
const studentsPanel = document.querySelector("#students-panel");
const studentModal = document.querySelector("#student-modal");
const studentForm = document.querySelector("#student-form");
const studentModalError = document.querySelector("#student-modal-error");
const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const courseInput = document.querySelector("#course");
const yearLevelInput = document.querySelector("#yearLevel");
const studentList = document.querySelector("#student-list");
const studentMessage = document.querySelector("#message");
const saveButton = document.querySelector("#save-button");
const studentSearchInput = document.querySelector("#student-search");
const studentClearSearch = document.querySelector("#student-clear-search");

// Teacher elements
const teachersPanel = document.querySelector("#teachers-panel");
const teacherModal = document.querySelector("#teacher-modal");
const teacherForm = document.querySelector("#teacher-form");
const teacherModalError = document.querySelector("#teacher-modal-error");
const teacherNameInput = document.querySelector("#teacher-name");
const teacherEmailInput = document.querySelector("#teacher-email");
const teacherDeptInput = document.querySelector("#teacher-department");
const teacherSubjectInput = document.querySelector("#teacher-subject");
const teacherList = document.querySelector("#teacher-list");
const teacherMessage = document.querySelector("#teacher-message");
const teacherSaveButton = document.querySelector("#teacher-save-button");
const teacherSearchInput = document.querySelector("#teacher-search");
const teacherClearSearch = document.querySelector("#teacher-clear-search");

// View & Delete Modals
const viewModal = document.querySelector("#view-modal");
const viewAvatar = document.querySelector("#view-avatar");
const viewName = document.querySelector("#view-name");
const viewBadge = document.querySelector("#view-badge");
const viewSubtitle = document.querySelector("#view-subtitle");
const viewId = document.querySelector("#view-id");
const viewEmail = document.querySelector("#view-email");
const viewExtraLabel = document.querySelector("#view-extra-label");
const viewExtraValue = document.querySelector("#view-extra-value");
const viewCreated = document.querySelector("#view-created");
const viewUpdated = document.querySelector("#view-updated");
const viewEditButton = document.querySelector("#view-edit-button");

const deleteModal = document.querySelector("#delete-modal");
const deleteTitle = document.querySelector("#delete-title");
const deleteDesc = document.querySelector("#delete-desc");
const deleteKeepButton = document.querySelector("#delete-keep-button");
const deleteConfirmButton = document.querySelector("#delete-confirm-button");

// ================= HELPERS =================
function getInitials(fullName = "") {
    const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(isoString) {
    if (!isoString) return "N/A";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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

function openModal(modal) {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
}

function closeModal(modal) {
    modal.hidden = true;
    if (
        studentModal.hidden &&
        teacherModal.hidden &&
        viewModal.hidden &&
        deleteModal.hidden
    ) {
        document.body.style.overflow = "";
    }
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

// Modal close listeners
document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
    });
});

[studentModal, teacherModal, viewModal, deleteModal].forEach((modal) => {
    modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal(modal);
    });
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        [studentModal, teacherModal, viewModal, deleteModal].forEach((m) => {
            if (!m.hidden) closeModal(m);
        });
    }
});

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

    userAvatar.textContent = getInitials(user.name);
    userNameEl.textContent = user.name;
    userRoleBadge.textContent = user.role === "teacher" ? "Teacher" : "Student";
    statRole.textContent = user.role === "teacher" ? "Teacher" : "Student";
    statEmail.textContent = user.email;

    switchDashboardSection(user.role === "teacher" ? "teachers" : "students");
    await Promise.all([loadStudents(), loadTeachers()]);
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

// ================= DASHBOARD NAVIGATION & TOOLBAR =================
function switchDashboardSection(section) {
    activeSection = section;
    const isStudents = section === "students";
    studentsPanel.hidden = !isStudents;
    teachersPanel.hidden = isStudents;

    navTabs.forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.section === section);
    });

    if (isStudents) {
        sectionEyebrow.textContent = "STUDENT MANAGEMENT";
        sectionHeading.innerHTML = "Student directory<span>.</span>";
        sectionIntro.textContent = "Add, view, edit, and organize student records, courses, and year levels.";
        btnOpenAdd.textContent = "+ Add Student";
    } else {
        sectionEyebrow.textContent = "TEACHER MANAGEMENT";
        sectionHeading.innerHTML = "Teacher directory<span>.</span>";
        sectionIntro.textContent = "Add, edit, and organize faculty records, departments, and subjects handled.";
        btnOpenAdd.textContent = "+ Add Teacher";
    }
}

navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchDashboardSection(tab.dataset.section));
});

document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchDashboardSection(btn.dataset.jump));
});

btnOpenAdd.addEventListener("click", () => {
    if (activeSection === "students") {
        openStudentModal();
    } else {
        openTeacherModal();
    }
});

btnRefresh.addEventListener("click", async () => {
    btnRefresh.disabled = true;
    await Promise.all([loadStudents(), loadTeachers()]);
    const targetBanner = activeSection === "students" ? studentMessage : teacherMessage;
    setBanner(targetBanner, "Directory refreshed from MongoDB.", "success");
    btnRefresh.disabled = false;
});

btnExportCsv.addEventListener("click", () => {
    const isStudents = activeSection === "students";
    const rows = isStudents ? students : teachers;
    if (!rows.length) {
        setBanner(isStudents ? studentMessage : teacherMessage, "Nothing to export yet.", "info");
        return;
    }
    const headers = isStudents
        ? ["ID", "Name", "Email", "Course", "YearLevel"]
        : ["ID", "Name", "Email", "Department", "Subject"];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const lines = [
        headers.join(","),
        ...rows.map((r) =>
            (isStudents
                ? [r._id, r.name, r.email, r.course, r.yearLevel]
                : [r._id, r.name, r.email, r.department, r.subject]
            ).map(escapeCsv).join(",")
        )
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isStudents ? "bmt-students.csv" : "bmt-teachers.csv";
    link.click();
    URL.revokeObjectURL(url);
});

// ================= STUDENTS CRUD =================
function openStudentModal(student = null) {
    setBanner(studentModalError, "");
    studentForm.reset();
    if (student) {
        editingStudentId = student._id;
        nameInput.value = student.name || "";
        emailInput.value = student.email || "";
        courseInput.value = student.course || "";
        yearLevelInput.value = student.yearLevel || "";
        document.querySelector("#form-title").textContent = "Edit student";
        document.querySelector("#student-modal-sub").textContent = "Update the student details below and save your changes.";
        saveButton.textContent = "Save Changes";
    } else {
        editingStudentId = null;
        document.querySelector("#form-title").textContent = "Add a student";
        document.querySelector("#student-modal-sub").textContent = "Register a student's course, year level, and email.";
        saveButton.textContent = "Add Student";
    }
    openModal(studentModal);
    nameInput.focus();
}

async function loadStudents() {
    try {
        const result = await request("/api/students");
        students = result.data || [];
        renderStudents();
        if (studentMessage.textContent === "Loading students…") {
            setBanner(studentMessage, `Showing ${students.length} registered ${students.length === 1 ? "student" : "students"}.`, "info");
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
            ? 'No students yet. Click "+ Add Student" to register your first student.'
            : "No students match your search.";

    for (const student of matches) {
        const row = document.createElement("tr");

        const nameTd = document.createElement("td");
        const nameWrap = document.createElement("div");
        nameWrap.className = "name-cell";
        const avatar = document.createElement("span");
        avatar.className = "row-avatar";
        avatar.textContent = getInitials(student.name);
        const stack = document.createElement("div");
        stack.className = "name-stack";
        const strong = document.createElement("strong");
        strong.textContent = student.name;
        const small = document.createElement("small");
        small.textContent = `Added ${formatDate(student.createdAt)}`;
        stack.append(strong, small);
        nameWrap.append(avatar, stack);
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

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.textContent = "View";
        viewBtn.className = "view-button";
        viewBtn.addEventListener("click", () => viewRecordById("student", student._id));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.textContent = "Edit";
        editBtn.className = "edit-button";
        editBtn.addEventListener("click", () => editStudent(student._id));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-button";
        deleteBtn.addEventListener("click", () => openDeleteModal("student", student));

        actionsTd.append(viewBtn, editBtn, deleteBtn);
        row.append(nameTd, emailTd, courseTd, yearTd, actionsTd);
        studentList.append(row);
    }
}

async function editStudent(id) {
    try {
        const result = await request(`/api/students/${id}`);
        openStudentModal(result.data);
    } catch (error) {
        setBanner(studentMessage, error.message, "error");
    }
}

studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        course: courseInput.value.trim(),
        yearLevel: Number(yearLevelInput.value)
    };

    saveButton.disabled = true;
    setBanner(studentModalError, "");
    try {
        const isEdit = editingStudentId !== null;
        const url = isEdit ? `/api/students/${editingStudentId}` : "/api/students";
        const result = await request(url, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        closeModal(studentModal);
        setBanner(studentMessage, result.message, "success");
        await loadStudents();
    } catch (error) {
        setBanner(studentModalError, error.message, "error");
    } finally {
        saveButton.disabled = false;
    }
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
function openTeacherModal(teacher = null) {
    setBanner(teacherModalError, "");
    teacherForm.reset();
    if (teacher) {
        editingTeacherId = teacher._id;
        teacherNameInput.value = teacher.name || "";
        teacherEmailInput.value = teacher.email || "";
        teacherDeptInput.value = teacher.department || "";
        teacherSubjectInput.value = teacher.subject || "";
        document.querySelector("#teacher-form-title").textContent = "Edit teacher";
        document.querySelector("#teacher-modal-sub").textContent = "Update the teacher details below and save your changes.";
        teacherSaveButton.textContent = "Save Changes";
    } else {
        editingTeacherId = null;
        document.querySelector("#teacher-form-title").textContent = "Add a teacher";
        document.querySelector("#teacher-modal-sub").textContent = "Register a teacher's department, subject handled, and email.";
        teacherSaveButton.textContent = "Add Teacher";
    }
    openModal(teacherModal);
    teacherNameInput.focus();
}

async function loadTeachers() {
    try {
        const result = await request("/api/teachers");
        teachers = result.data || [];
        renderTeachers();
        if (teacherMessage.textContent === "Loading teachers…") {
            setBanner(teacherMessage, `Showing ${teachers.length} registered ${teachers.length === 1 ? "teacher" : "teachers"}.`, "info");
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

    const uniqueDepts = new Set(teachers.map((t) => (t.department || "").trim().toLowerCase()).filter(Boolean));
    navTeacherCount.textContent = teachers.length;
    statTeachers.textContent = teachers.length;
    statDepartments.textContent = `${uniqueDepts.size} active ${uniqueDepts.size === 1 ? "department" : "departments"}`;

    document.querySelector("#teacher-count").textContent = query
        ? `${matches.length} of ${teachers.length} teachers`
        : `${teachers.length} ${teachers.length === 1 ? "teacher" : "teachers"}`;
    teacherClearSearch.hidden = !query;

    teacherList.replaceChildren();
    const emptyState = document.querySelector("#teacher-empty-state");
    emptyState.hidden = matches.length > 0;
    emptyState.textContent =
        teachers.length === 0
            ? 'No teachers yet. Click "+ Add Teacher" to register your first teacher.'
            : "No teachers match your search.";

    for (const teacher of matches) {
        const row = document.createElement("tr");

        const nameTd = document.createElement("td");
        const nameWrap = document.createElement("div");
        nameWrap.className = "name-cell";
        const avatar = document.createElement("span");
        avatar.className = "row-avatar teacher-avatar";
        avatar.textContent = getInitials(teacher.name);
        const stack = document.createElement("div");
        stack.className = "name-stack";
        const strong = document.createElement("strong");
        strong.textContent = teacher.name;
        const small = document.createElement("small");
        small.textContent = `Added ${formatDate(teacher.createdAt)}`;
        stack.append(strong, small);
        nameWrap.append(avatar, stack);
        nameTd.append(nameWrap);

        const deptTd = document.createElement("td");
        const deptStack = document.createElement("div");
        deptStack.className = "name-stack";
        const deptStrong = document.createElement("strong");
        deptStrong.textContent = teacher.department;
        const subjSmall = document.createElement("small");
        subjSmall.textContent = teacher.subject;
        deptStack.append(deptStrong, subjSmall);
        deptTd.append(deptStack);

        const emailTd = document.createElement("td");
        emailTd.textContent = teacher.email;

        const actionsTd = document.createElement("td");
        actionsTd.className = "actions-cell";

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.textContent = "View";
        viewBtn.className = "view-button";
        viewBtn.addEventListener("click", () => viewRecordById("teacher", teacher._id));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.textContent = "Edit";
        editBtn.className = "edit-button";
        editBtn.addEventListener("click", () => editTeacher(teacher._id));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-button";
        deleteBtn.addEventListener("click", () => openDeleteModal("teacher", teacher));

        actionsTd.append(viewBtn, editBtn, deleteBtn);
        row.append(nameTd, deptTd, emailTd, actionsTd);
        teacherList.append(row);
    }
}

async function editTeacher(id) {
    try {
        const result = await request(`/api/teachers/${id}`);
        openTeacherModal(result.data);
    } catch (error) {
        setBanner(teacherMessage, error.message, "error");
    }
}

teacherForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = {
        name: teacherNameInput.value.trim(),
        email: teacherEmailInput.value.trim(),
        department: teacherDeptInput.value.trim(),
        subject: teacherSubjectInput.value.trim()
    };

    teacherSaveButton.disabled = true;
    setBanner(teacherModalError, "");
    try {
        const isEdit = editingTeacherId !== null;
        const url = isEdit ? `/api/teachers/${editingTeacherId}` : "/api/teachers";
        const result = await request(url, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        closeModal(teacherModal);
        setBanner(teacherMessage, result.message, "success");
        await loadTeachers();
    } catch (error) {
        setBanner(teacherModalError, error.message, "error");
    } finally {
        teacherSaveButton.disabled = false;
    }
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

// ================= VIEW BY ID MODAL =================
async function viewRecordById(type, id) {
    const endpoint = type === "teacher" ? `/api/teachers/${id}` : `/api/students/${id}`;
    const banner = type === "teacher" ? teacherMessage : studentMessage;
    try {
        const result = await request(endpoint);
        const rec = result.data;
        viewedRecord = { type, record: rec };

        viewAvatar.textContent = getInitials(rec.name);
        viewAvatar.classList.toggle("teacher-avatar", type === "teacher");
        viewName.textContent = rec.name;
        viewId.textContent = rec._id;
        viewEmail.textContent = rec.email;
        viewCreated.textContent = formatDate(rec.createdAt);
        viewUpdated.textContent = formatDate(rec.updatedAt);

        if (type === "teacher") {
            viewBadge.textContent = rec.subject;
            viewBadge.classList.add("dept-tag");
            viewSubtitle.textContent = rec.department;
            viewExtraLabel.textContent = "SUBJECT HANDLED";
            viewExtraValue.textContent = rec.subject;
            viewEditButton.textContent = "Edit Teacher";
        } else {
            viewBadge.textContent = `Year ${rec.yearLevel}`;
            viewBadge.classList.remove("dept-tag");
            viewSubtitle.textContent = rec.course;
            viewExtraLabel.textContent = "COURSE";
            viewExtraValue.textContent = rec.course;
            viewEditButton.textContent = "Edit Student";
        }

        openModal(viewModal);
    } catch (error) {
        setBanner(banner, error.message, "error");
    }
}

viewEditButton.addEventListener("click", () => {
    if (!viewedRecord) return;
    const { type, record } = viewedRecord;
    closeModal(viewModal);
    if (type === "teacher") {
        openTeacherModal(record);
    } else {
        openStudentModal(record);
    }
});

// ================= DELETE CONFIRMATION MODAL =================
function openDeleteModal(type, record) {
    pendingDelete = { type, record };
    if (type === "teacher") {
        deleteTitle.textContent = "Remove teacher record?";
        deleteDesc.textContent = `${record.name} (${record.department}) will be removed from the teacher list.`;
        deleteKeepButton.textContent = "Keep Teacher";
        deleteConfirmButton.textContent = "Delete Teacher";
    } else {
        deleteTitle.textContent = "Remove student record?";
        deleteDesc.textContent = `${record.name} (${record.course}) will be removed from the student list.`;
        deleteKeepButton.textContent = "Keep Student";
        deleteConfirmButton.textContent = "Delete Student";
    }
    openModal(deleteModal);
}

deleteConfirmButton.addEventListener("click", async () => {
    if (!pendingDelete) return;
    const { type, record } = pendingDelete;
    const endpoint = type === "teacher" ? `/api/teachers/${record._id}` : `/api/students/${record._id}`;
    const banner = type === "teacher" ? teacherMessage : studentMessage;

    deleteConfirmButton.disabled = true;
    try {
        const result = await request(endpoint, { method: "DELETE" });
        closeModal(deleteModal);
        pendingDelete = null;
        setBanner(banner, result.message, "success");
        if (type === "teacher") {
            await loadTeachers();
        } else {
            await loadStudents();
        }
    } catch (error) {
        closeModal(deleteModal);
        setBanner(banner, error.message, "error");
    } finally {
        deleteConfirmButton.disabled = false;
    }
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
