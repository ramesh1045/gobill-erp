const normalise = (role) => String(role || '').trim().toLowerCase();

/**
 * Allow the request only when req.user.role is one of `allowedRoles`.
 * Role names are compared case-insensitively ("Admin" === "ADMIN").
 */
const authorizeRoles = (...allowedRoles) => {
    const allowed = allowedRoles.flat().map(normalise);

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        if (!allowed.includes(normalise(req.user.role))) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Only ${allowedRoles.flat().join(', ')} can access this route.`,
            });
        }

        next();
    };
};

module.exports = authorizeRoles;
