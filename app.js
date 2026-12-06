require("dotenv").config();

const express = require("express");
const path = require("path");
const connectDB = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// BODY PARSER
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MAIN ROUTE
app.get("/", (req, res) => {
    if (req.headers.accept && req.headers.accept.includes("text/html")) {
        return res.sendFile(path.join(__dirname, "public", "index.html"));
    }
    res.json({
        message: "Student & Teacher Management API is running"
    });
});

// STATIC FRONTEND FILES
app.use(express.static(path.join(__dirname, "public")));
app.get("/home", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// AUTH ROUTES
app.use("/api/auth", authRoutes);

// STUDENT ROUTES
app.use("/api/students", studentRoutes);

// TEACHER ROUTES
app.use("/api/teachers", teacherRoutes);

// INVALID ROUTES (404)
app.use((req, res, next) => {
    res.status(404).json({
        message: "API endpoint not found"
    });
});

// ERROR HANDLER
app.use(errorHandler);

// START SERVER AFTER DATABASE CONNECTION
const startServer = async () => {
    try {
        await connectDB();
        const PORT = process.env.PORT || 3000;
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Unable to start application:", error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    startServer();
}

module.exports = app;
