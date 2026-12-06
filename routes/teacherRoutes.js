const express = require("express");
const router = express.Router();

const {
    createTeacher,
    getTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher
} = require("../controllers/teacherController");

// CREATE
router.post("/", createTeacher);

// READ ALL
router.get("/", getTeachers);

// READ ONE
router.get("/:id", getTeacherById);

// UPDATE
router.put("/:id", updateTeacher);

// DELETE
router.delete("/:id", deleteTeacher);

module.exports = router;
