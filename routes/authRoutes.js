const express = require("express");
const router = express.Router();

const { register, login, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

// REGISTER STUDENT OR TEACHER
router.post("/register", register);

// LOGIN
router.post("/login", login);

// GET CURRENT LOGGED-IN USER
router.get("/me", protect, getMe);

module.exports = router;
