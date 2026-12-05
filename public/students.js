const form = document.querySelector('#student-form');
const nameInput = document.querySelector('#name');
const emailInput = document.querySelector('#email');
const courseInput = document.querySelector('#course');
const yearLevelInput = document.querySelector('#yearLevel');
const list = document.querySelector('#student-list');
const message = document.querySelector('#message');
const saveButton = document.querySelector('#save-button');
const cancelButton = document.querySelector('#cancel-button');
const searchInput = document.querySelector('#student-search');
let students = [];
let searchQuery = '';
let editingId = null;
let busy = false;

function showMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error', isError);
}

async function request(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Request failed. Please try again.');
    }
    return data;
}

function resetForm() {
    editingId = null;
    form.reset();
    document.querySelector('#form-title').textContent = 'Add a student';
    saveButton.textContent = 'Add Student';
    cancelButton.hidden = true;
}

function setBusy(value) {
    busy = value;
    for (const button of document.querySelectorAll('button')) {
        button.disabled = value;
    }
    nameInput.disabled = value;
    emailInput.disabled = value;
    courseInput.disabled = value;
    yearLevelInput.disabled = value;
}

async function loadStudents() {
    const result = await request('/api/students');
    students = result.data || [];
    renderStudents();
}

function renderStudents() {
    const query = searchQuery;
    const matches = students.filter(student =>
        [student.name, student.email, student.course, student.yearLevel]
            .some(value => String(value ?? '').toLowerCase().includes(query))
    );
    list.replaceChildren();
    document.querySelector('#student-count').textContent = query
        ? `${matches.length} of ${students.length} students`
        : students.length + ' student(s)';
    const emptyState = document.querySelector('#empty-state');
    emptyState.hidden = matches.length > 0;
    emptyState.textContent = students.length === 0
        ? 'No students yet. Add your first student using the form.'
        : 'No students match your search. Try a different name, email, course, or year level.';
    for (const student of matches) {
        const row = document.createElement('tr');
        // textContent prevents student input from being treated as HTML.
        for (const value of [student.name, student.email, student.course, student.yearLevel]) {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.append(cell);
        }
        const actions = document.createElement('td');
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.className = 'edit-button';
        editButton.setAttribute('aria-label', 'Edit ' + student.name);
        editButton.disabled = busy;
        editButton.addEventListener('click', () => {
            editStudent(student);
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.textContent = 'Delete';
        deleteButton.className = 'delete-button';
        deleteButton.setAttribute('aria-label', 'Delete ' + student.name);
        deleteButton.disabled = busy;
        deleteButton.addEventListener('click', () => {
            deleteStudent(student);
        });

        actions.append(editButton, deleteButton);
        row.append(actions);
        list.append(row);
    }
}

async function editStudent(student) {
    if (busy) {
        return;
    }
    setBusy(true);
    try {
        const result = await request(`/api/students/${student._id}`);
        const current = result.data;
        editingId = current._id;
        nameInput.value = current.name;
        emailInput.value = current.email || '';
        courseInput.value = current.course;
        yearLevelInput.value = current.yearLevel || '';
        document.querySelector('#form-title').textContent = 'Edit student';
        saveButton.textContent = 'Update';
        cancelButton.hidden = false;
        showMessage(`Editing ${current.name}. Update the fields and save your changes.`);
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
    nameInput.focus();
}

async function deleteStudent(student) {
    if (busy || !window.confirm(`Delete ${student.name}?`)) {
        return;
    }
    setBusy(true);
    try {
        const result = await request(`/api/students/${student._id}`, { method: 'DELETE' });
        if (editingId === student._id) {
            resetForm();
        }
        showMessage(result.message);
        await loadStudents();
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) {
        return;
    }
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const course = courseInput.value.trim();
    const yearLevel = yearLevelInput.value;
    if (!name || !email || !course || !yearLevel) {
        showMessage('Name, email, course, and year level are required!', true);
        return;
    }
    setBusy(true);
    try {
        // Form input values become req.body on the Express server.
        let url = '/api/students';
        let method = 'POST';
        if (editingId !== null) {
            url = '/api/students/' + editingId;
            method = 'PUT';
        }

        const result = await request(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, course, yearLevel })
        });
        resetForm();
        showMessage(result.message);
        await loadStudents();
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        setBusy(false);
    }
});

cancelButton.addEventListener('click', () => {
    resetForm();
    showMessage('Edit cancelled. You can add a new student.');
});

document.querySelector('#student-search-form').addEventListener('submit', event => {
    event.preventDefault();
});
document.querySelector('#search-button').addEventListener('click', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderStudents();
});

loadStudents().then(() => showMessage('Ready to manage your students.'))
    .catch(error => showMessage(error.message, true));
