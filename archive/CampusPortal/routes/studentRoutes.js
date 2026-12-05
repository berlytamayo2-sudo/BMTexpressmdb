const express = require('express');
const path = require('path');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireRole('student'));

router.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'student', 'dashboard.html'));
});

router.get('/grades', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'student', 'grades.html'));
});

router.get('/enrollment', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'student', 'enrollment.html'));
});

module.exports = router;
