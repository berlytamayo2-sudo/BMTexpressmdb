const express = require('express');
const path = require('path');
const maintenanceMiddleware = require('./middleware/maintenanceMiddleware');
const adminRoutes = require('./routes/adminRoutes');
const studentRoutes = require('./routes/studentRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const staffRoutes = require('./routes/staffRoutes');

const app = express();


app.set('simulatedRole', process.env.SIMULATED_ROLE || 'student');
app.set('maintenanceMode', process.env.MAINTENANCE_MODE === 'true');


app.get('/styles.css', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'styles.css'));
});

app.use(maintenanceMiddleware);

app.use((req, res, next) => {
    req.user = { role: req.app.get('simulatedRole') };
    next();
});

app.get('/', (req, res) => {
    const role = req.user.role;
    if (!['admin', 'student', 'teacher', 'staff'].includes(role)) {
        return res.status(403).type('text').send('Access Denied');
    }
    res.redirect(`/${role}/dashboard`);
});


app.use('/admin', adminRoutes);
app.use('/student', studentRoutes);
app.use('/teacher', teacherRoutes);
app.use('/staff', staffRoutes);

app.use((req, res) => {
    res.status(404).type('text').send('404 Not Found');
});

if (require.main === module) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
        console.log(`Campus Portal is running at http://localhost:${port}`);
    });
}

module.exports = app;
