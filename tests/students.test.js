const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const app = require("../app");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const User = require("../models/User");

test("Student CRUD, Teacher CRUD, and Dual-Role Auth API", async (t) => {
    let server;
    const createdStudentIds = [];
    const createdTeacherIds = [];
    const createdUserIds = [];
    const createdEmails = [];

    const token = randomUUID();
    const studentInput = {
        name: `Test Student ${token.slice(0, 6)}`,
        email: `student-${token}@example.test`,
        course: `BSIT ${token.slice(0, 4)}`,
        yearLevel: 2
    };
    const teacherInput = {
        name: `Test Teacher ${token.slice(0, 6)}`,
        email: `teacher-${token}@example.test`,
        department: "Computer Studies",
        subject: "Elective 3"
    };

    const json = (method, body, bearer) => ({
        method,
        headers: {
            "Content-Type": "application/json",
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {})
        },
        body: JSON.stringify(body)
    });

    try {
        const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        await Promise.all([Student.init(), Teacher.init(), User.init()]);

        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve) => server.once("listening", resolve));
        const base = `http://127.0.0.1:${server.address().port}`;

        let student;
        let otherStudent;
        let teacher;

        await t.test("GET / returns API status for JSON clients and HTML portal for browsers", async () => {
            const apiRes = await fetch(base, { headers: { Accept: "application/json" } });
            assert.equal(apiRes.status, 200);
            assert.equal((await apiRes.json()).message, "Student & Teacher Management API is running");

            const htmlRes = await fetch(base, { headers: { Accept: "text/html" } });
            assert.equal(htmlRes.status, 200);
            const html = await htmlRes.text();
            for (const id of [
                "login-form",
                "register-form",
                "name",
                "email",
                "course",
                "yearLevel",
                "teacher-name",
                "teacher-email",
                "teacher-department",
                "teacher-subject"
            ]) {
                assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
            }
            for (const asset of ["/students.js", "/students.css", "/home"]) {
                assert.equal((await fetch(base + asset)).status, 200);
            }
        });

        // ================= STUDENT CRUD =================
        await t.test("POST /api/students creates a student and rejects duplicates/invalid data", async () => {
            const response = await fetch(base + "/api/students", json("POST", studentInput));
            const body = await response.json();
            if (body.data) createdStudentIds.push(body.data._id);
            assert.equal(response.status, 201);
            assert.equal(body.message, "Student created successfully");
            student = body.data;

            const dup = await fetch(base + "/api/students", json("POST", studentInput));
            assert.equal(dup.status, 409);
            assert.equal((await dup.json()).message, "Duplicate value is not allowed");

            const invalid = await fetch(base + "/api/students", json("POST", { ...studentInput, email: `bad-${token}@example.test`, yearLevel: 6 }));
            assert.equal(invalid.status, 400);
            assert.equal((await invalid.json()).message, "Validation failed");
        });

        await t.test("GET, PUT, and DELETE /api/students work end-to-end", async () => {
            const allRes = await fetch(base + "/api/students");
            assert.equal(allRes.status, 200);
            const allBody = await allRes.json();
            assert.ok(allBody.data.some((row) => row._id === student._id));

            const oneRes = await fetch(base + "/api/students/" + student._id);
            assert.equal(oneRes.status, 200);
            assert.equal((await oneRes.json()).data._id, student._id);

            const updated = { ...studentInput, name: `${studentInput.name} Edited`, yearLevel: 5 };
            const putRes = await fetch(base + "/api/students/" + student._id, json("PUT", updated));
            assert.equal(putRes.status, 200);
            assert.equal((await putRes.json()).data.yearLevel, 5);

            const otherRes = await fetch(base + "/api/students", json("POST", { ...studentInput, email: `other-${token}@example.test` }));
            otherStudent = (await otherRes.json()).data;
            if (otherStudent) createdStudentIds.push(otherStudent._id);

            const delRes = await fetch(base + "/api/students/" + student._id, { method: "DELETE" });
            assert.equal(delRes.status, 200);
            assert.equal(await Student.findById(student._id), null);
            assert.ok(await Student.findById(otherStudent._id));
        });

        // ================= TEACHER CRUD =================
        await t.test("POST /api/teachers creates a teacher and rejects duplicates/invalid data", async () => {
            const response = await fetch(base + "/api/teachers", json("POST", teacherInput));
            const body = await response.json();
            if (body.data) createdTeacherIds.push(body.data._id);
            assert.equal(response.status, 201);
            assert.equal(body.message, "Teacher created successfully");
            teacher = body.data;

            const dup = await fetch(base + "/api/teachers", json("POST", teacherInput));
            assert.equal(dup.status, 409);
            assert.equal((await dup.json()).message, "Duplicate value is not allowed");

            const invalid = await fetch(base + "/api/teachers", json("POST", { name: "Missing Fields" }));
            assert.equal(invalid.status, 400);
            assert.equal((await invalid.json()).message, "Validation failed");
        });

        await t.test("GET, PUT, and DELETE /api/teachers work end-to-end", async () => {
            const allRes = await fetch(base + "/api/teachers");
            assert.equal(allRes.status, 200);
            const allBody = await allRes.json();
            assert.equal(typeof allBody.count, "number");
            assert.ok(allBody.data.some((row) => row._id === teacher._id));

            const oneRes = await fetch(base + "/api/teachers/" + teacher._id);
            assert.equal(oneRes.status, 200);
            assert.equal((await oneRes.json()).data.department, teacherInput.department);

            const putRes = await fetch(
                base + "/api/teachers/" + teacher._id,
                json("PUT", { ...teacherInput, subject: "Web & Mobile Systems" })
            );
            assert.equal(putRes.status, 200);
            const putBody = await putRes.json();
            assert.equal(putBody.message, "Teacher updated successfully");
            assert.equal(putBody.data.subject, "Web & Mobile Systems");

            const badId = await fetch(base + "/api/teachers/abc");
            assert.equal(badId.status, 400);
            assert.equal((await badId.json()).message, "Invalid resource ID");

            const missingId = await fetch(base + "/api/teachers/" + new mongoose.Types.ObjectId());
            assert.equal(missingId.status, 404);
            assert.equal((await missingId.json()).message, "Teacher not found");

            const delRes = await fetch(base + "/api/teachers/" + teacher._id, { method: "DELETE" });
            assert.equal(delRes.status, 200);
            assert.equal((await delRes.json()).message, "Teacher deleted successfully");
            assert.equal(await Teacher.findById(teacher._id), null);
        });

        // ================= DUAL-ROLE AUTH (STUDENT & TEACHER) =================
        await t.test("Register & Login as Student creates account + student profile and authenticates /me", async () => {
            const email = `auth-student-${token}@example.test`;
            createdEmails.push(email);

            const regRes = await fetch(
                base + "/api/auth/register",
                json("POST", {
                    role: "student",
                    name: "Auth Student",
                    email,
                    password: "password123",
                    course: "BSCS",
                    yearLevel: 3
                })
            );
            const regBody = await regRes.json();
            assert.equal(regRes.status, 201);
            assert.equal(regBody.user.role, "student");
            assert.ok(regBody.token);
            createdUserIds.push(regBody.user.id);

            // Auto-created student record in directory
            const studentDoc = await Student.findOne({ email });
            assert.ok(studentDoc);
            createdStudentIds.push(studentDoc._id);
            assert.equal(studentDoc.course, "BSCS");

            // Login
            const loginRes = await fetch(base + "/api/auth/login", json("POST", { email, password: "password123" }));
            assert.equal(loginRes.status, 200);
            const loginBody = await loginRes.json();
            assert.equal(loginBody.user.role, "student");

            // Protected /me
            const meRes = await fetch(base + "/api/auth/me", {
                headers: { Authorization: `Bearer ${loginBody.token}` }
            });
            assert.equal(meRes.status, 200);
            assert.equal((await meRes.json()).user.email, email);

            // Reject wrong password and missing token
            const badPw = await fetch(base + "/api/auth/login", json("POST", { email, password: "wrongpassword" }));
            assert.equal(badPw.status, 401);

            const noAuth = await fetch(base + "/api/auth/me");
            assert.equal(noAuth.status, 401);
        });

        await t.test("Register & Login as Teacher creates account + teacher profile and blocks duplicate email", async () => {
            const email = `auth-teacher-${token}@example.test`;
            createdEmails.push(email);

            const regRes = await fetch(
                base + "/api/auth/register",
                json("POST", {
                    role: "teacher",
                    name: "Prof. Auth Teacher",
                    email,
                    password: "password123",
                    department: "IT Department",
                    subject: "Elective 3"
                })
            );
            const regBody = await regRes.json();
            assert.equal(regRes.status, 201);
            assert.equal(regBody.user.role, "teacher");
            assert.ok(regBody.token);
            createdUserIds.push(regBody.user.id);

            // Auto-created teacher record in directory
            const teacherDoc = await Teacher.findOne({ email });
            assert.ok(teacherDoc);
            createdTeacherIds.push(teacherDoc._id);
            assert.equal(teacherDoc.department, "IT Department");

            // Duplicate registration rejected
            const dupReg = await fetch(
                base + "/api/auth/register",
                json("POST", {
                    role: "teacher",
                    name: "Duplicate",
                    email,
                    password: "password123",
                    department: "IT",
                    subject: "Elective 3"
                })
            );
            assert.equal(dupReg.status, 409);

            // Invalid role rejected
            const badRole = await fetch(
                base + "/api/auth/register",
                json("POST", {
                    role: "admin",
                    name: "Bad Role",
                    email: `badrole-${token}@example.test`,
                    password: "password123"
                })
            );
            assert.equal(badRole.status, 400);
        });

        await t.test("Unknown route returns 404 API endpoint not found", async () => {
            const unknownRoute = await fetch(base + "/api/unknown");
            assert.equal(unknownRoute.status, 404);
            assert.equal((await unknownRoute.json()).message, "API endpoint not found");
        });
    } finally {
        if (createdStudentIds.length) await Student.deleteMany({ _id: { $in: createdStudentIds } });
        if (createdTeacherIds.length) await Teacher.deleteMany({ _id: { $in: createdTeacherIds } });
        if (createdUserIds.length) await User.deleteMany({ _id: { $in: createdUserIds } });
        if (createdEmails.length) {
            await Student.deleteMany({ email: { $in: createdEmails } });
            await Teacher.deleteMany({ email: { $in: createdEmails } });
            await User.deleteMany({ email: { $in: createdEmails } });
        }
        if (server) await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
    }
});
