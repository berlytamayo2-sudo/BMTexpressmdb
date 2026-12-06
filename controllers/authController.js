const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { hashPassword, verifyPassword, createAuthToken } = require("../middleware/authMiddleware");

// REGISTER (Student or Teacher)
exports.register = async (req, res, next) => {
    try {
        const { name, email, password, role, course, yearLevel, department, subject } = req.body || {};

        const cleanName = typeof name === "string" ? name.trim() : "";
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const cleanRole = typeof role === "string" ? role.trim().toLowerCase() : "";

        if (!cleanName || !cleanEmail || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters long"
            });
        }

        if (cleanRole !== "student" && cleanRole !== "teacher") {
            return res.status(400).json({
                message: "Role must be either student or teacher"
            });
        }

        if (cleanRole === "student") {
            const parsedYear = Number(yearLevel);
            if (!course || typeof course !== "string" || !course.trim()) {
                return res.status(400).json({
                    message: "Course is required for student registration"
                });
            }
            if (!Number.isInteger(parsedYear) || parsedYear < 1 || parsedYear > 5) {
                return res.status(400).json({
                    message: "Year level must be a whole number from 1 to 5"
                });
            }
        }

        if (cleanRole === "teacher") {
            if (!department || typeof department !== "string" || !department.trim()) {
                return res.status(400).json({
                    message: "Department is required for teacher registration"
                });
            }
            if (!subject || typeof subject !== "string" || !subject.trim()) {
                return res.status(400).json({
                    message: "Subject is required for teacher registration"
                });
            }
        }

        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(password),
            role: cleanRole
        });

        // Also create a directory record for the newly registered Student or Teacher if not already listed.
        if (cleanRole === "student") {
            const existingStudent = await Student.findOne({ email: cleanEmail });
            if (!existingStudent) {
                await Student.create({
                    name: cleanName,
                    email: cleanEmail,
                    course: course.trim(),
                    yearLevel: Number(yearLevel)
                });
            }
        } else if (cleanRole === "teacher") {
            const existingTeacher = await Teacher.findOne({ email: cleanEmail });
            if (!existingTeacher) {
                await Teacher.create({
                    name: cleanName,
                    email: cleanEmail,
                    department: department.trim(),
                    subject: subject.trim()
                });
            }
        }

        const token = createAuthToken(user);
        res.status(201).json({
            message: `${cleanRole === "teacher" ? "Teacher" : "Student"} registered successfully`,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

// LOGIN
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!cleanEmail || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({ email: cleanEmail }).select("+passwordHash");
        if (!user || !verifyPassword(password, user.passwordHash)) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = createAuthToken(user);
        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

// CURRENT AUTHENTICATED USER
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(401).json({
                message: "Account no longer exists"
            });
        }
        res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};
