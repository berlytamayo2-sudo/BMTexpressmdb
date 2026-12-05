const express = require('express');
const path = require('path');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(requireRole('staff'));

router.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'staff', 'dashboard.html'));
});

router.get('/records', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'staff', 'records.html'));
});

router.get('/services', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'staff', 'services.html'));
});

module.exports = router;
