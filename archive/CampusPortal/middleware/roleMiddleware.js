// The role is assigned on the server, never read from a URL or request header.
function requireRole(allowedRole) {
    return (req, res, next) => {
        if (!req.user || req.user.role !== allowedRole) {
            return res.status(403).type('text').send('Access Denied');
        }

        next();
    };
}

module.exports = requireRole;
