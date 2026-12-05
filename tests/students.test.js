const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const app = require("../app");
const Student = require("../models/Student");

test("Module 8 Student Management API CRUD and error handling", async (t) => {
    let server;
    const createdIds = [];
    const token = randomUUID();
    const input = {
        name: `Test ${token}`,
        email: `${token}@example.test`,
        course: `Course ${token.slice(0, 8)}`,
        yearLevel: 2
    };
    const json = (method, body) => ({
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });

    try {
        const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        await Student.init();

        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve) => server.once("listening", resolve));
        const base = `http://127.0.0.1:${server.address().port}`;
        let student;
        let otherStudent;

        await t.test("GET / returns API status for JSON clients and HTML for browsers", async () => {
            const apiRes = await fetch(base, { headers: { Accept: "application/json" } });
            assert.equal(apiRes.status, 200);
            assert.equal((await apiRes.json()).message, "Student Management API is running");

            const htmlRes = await fetch(base, { headers: { Accept: "text/html" } });
            assert.equal(htmlRes.status, 200);
            const html = await htmlRes.text();
            for (const field of ["name", "email", "course", "yearLevel"]) {
                assert.ok(html.includes(`id="${field}"`));
            }
            for (const asset of ["/students.js", "/students.css", "/home"]) {
                assert.equal((await fetch(base + asset)).status, 200);
            }
        });

        await t.test("TC-01: POST /api/students returns 201 and saves student", async () => {
            const response = await fetch(base + "/api/students", json("POST", input));
            const body = await response.json();
            if (body.data) createdIds.push(body.data._id);
            assert.equal(response.status, 201);
            assert.equal(body.message, "Student created successfully");
            student = body.data;

            const saved = await mongoose.connection.collection("students").findOne({ email: input.email });
            assert.ok(saved);
            for (const key of Object.keys(input)) assert.equal(saved[key], input[key]);
            assert.equal(saved._id.toString(), student._id);
        });

        await t.test("TC-08: Duplicate email returns 409", async () => {
            const response = await fetch(base + "/api/students", json("POST", input));
            assert.equal(response.status, 409);
            assert.equal((await response.json()).message, "Duplicate value is not allowed");
            assert.equal(await Student.countDocuments({ email: input.email }), 1);
        });

        await t.test("TC-07: Missing required fields and invalid year levels return 400", async () => {
            const invalid = [];
            for (const field of Object.keys(input)) {
                const missing = { ...input, email: `invalid-${token}@example.test` };
                delete missing[field];
                invalid.push(missing);
            }
            for (const yearLevel of [0, 6, -1, "abc", "", null]) {
                invalid.push({ ...input, email: `invalid-${token}@example.test`, yearLevel });
            }
            invalid.push({ ...input, name: "   " }, { ...input, course: "   " }, { ...input, email: "   " });

            for (const payload of invalid) {
                const response = await fetch(base + "/api/students", json("POST", payload));
                assert.equal(response.status, 400, JSON.stringify(payload));
                assert.equal((await response.json()).message, "Validation failed");
            }
            assert.equal(await Student.countDocuments({ email: `invalid-${token}@example.test` }), 0);

            const malformed = await fetch(base + "/api/students", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{invalid"
            });
            assert.equal(malformed.status, 400);
        });

        await t.test("TC-02 & TC-03: GET all students and GET student by ID", async () => {
            const allRes = await fetch(base + "/api/students");
            assert.equal(allRes.status, 200);
            const allBody = await allRes.json();
            assert.equal(typeof allBody.count, "number");
            assert.ok(allBody.data.some((row) => row._id === student._id));

            const detailRes = await fetch(base + "/api/students/" + student._id);
            assert.equal(detailRes.status, 200);
            const detailBody = await detailRes.json();
            assert.deepEqual(detailBody.data, student);
        });

        await t.test("TC-04: PUT /api/students/:id updates all fields", async () => {
            const updated = {
                name: `${input.name} edited`,
                email: `edited-${input.email}`,
                course: `${input.course} updated`,
                yearLevel: 5
            };
            const response = await fetch(base + "/api/students/" + student._id, json("PUT", updated));
            assert.equal(response.status, 200);
            const body = await response.json();
            assert.equal(body.message, "Student updated successfully");
            assert.equal(body.data.course, updated.course);
            assert.equal(body.data.yearLevel, 5);

            const saved = await Student.findById(student._id);
            for (const key of Object.keys(updated)) assert.equal(saved[key], updated[key]);
        });

        await t.test("Invalid PUT leaves saved document unchanged", async () => {
            const before = await Student.findById(student._id).lean();
            for (const payload of [{ yearLevel: 6 }, { name: " " }, { email: "" }, { course: "" }]) {
                const response = await fetch(base + "/api/students/" + student._id, json("PUT", payload));
                assert.equal(response.status, 400);
            }
            assert.deepEqual(await Student.findById(student._id).lean(), before);
        });

        await t.test("Duplicate email PUT returns 409 and preserves both records", async () => {
            const res = await fetch(
                base + "/api/students",
                json("POST", { ...input, email: `other-${token}@example.test`, yearLevel: 1 })
            );
            const created = await res.json();
            if (created.data) createdIds.push(created.data._id);
            assert.equal(res.status, 201);
            otherStudent = created.data;

            const before = await Student.findById(student._id).lean();
            const response = await fetch(
                base + "/api/students/" + student._id,
                json("PUT", { ...input, email: otherStudent.email })
            );
            assert.equal(response.status, 409);
            assert.deepEqual(await Student.findById(student._id).lean(), before);
        });

        await t.test("TC-06 & TC-09: Invalid IDs, missing records, and invalid endpoints", async () => {
            for (const method of ["GET", "PUT", "DELETE"]) {
                const options = method === "PUT" ? json(method, input) : { method };
                const badId = await fetch(base + "/api/students/abc", options);
                assert.equal(badId.status, 400);
                assert.equal((await badId.json()).message, "Invalid resource ID");

                const missingId = await fetch(base + "/api/students/" + new mongoose.Types.ObjectId(), options);
                assert.equal(missingId.status, 404);
                assert.equal((await missingId.json()).message, "Student not found");
            }

            const unknownRoute = await fetch(base + "/api/teachers");
            assert.equal(unknownRoute.status, 404);
            assert.equal((await unknownRoute.json()).message, "API endpoint not found");
        });

        await t.test("TC-05: DELETE /api/students/:id removes only the selected record", async () => {
            const response = await fetch(base + "/api/students/" + student._id, { method: "DELETE" });
            assert.equal(response.status, 200);
            assert.equal((await response.json()).message, "Student deleted successfully");
            assert.equal(await Student.findById(student._id), null);
            assert.equal((await fetch(base + "/api/students/" + student._id)).status, 404);
            assert.ok(await Student.findById(otherStudent._id));
        });
    } finally {
        if (createdIds.length) await Student.deleteMany({ _id: { $in: createdIds } });
        if (server) await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
    }
});
