const express = require('express');
const path = require('path');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireRole('admin'));

router.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'dashboard.html'));
});

router.get('/users', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'users.html'));
});

router.get('/settings', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'settings.html'));
});

module.exports = router;
