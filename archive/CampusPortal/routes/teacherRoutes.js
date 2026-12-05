const express = require('express');
const path = require('path');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireRole('teacher'));

router.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'teacher', 'dashboard.html'));
});

router.get('/classes', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'teacher', 'classes.html'));
});

router.get('/grades', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'teacher', 'grades.html'));
});

module.exports = router;
