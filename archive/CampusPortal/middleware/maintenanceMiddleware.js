const path = require('path');

function maintenanceMiddleware(req, res, next) {
    if (req.app.get('maintenanceMode')) {
        return res.status(503).sendFile(
            path.join(__dirname, '..', 'public', 'maintenance.html')
        );
    }

    next();
}

module.exports = maintenanceMiddleware;
