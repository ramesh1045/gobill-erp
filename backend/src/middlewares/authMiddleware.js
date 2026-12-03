const jwt = require('jsonwebtoken');
const { findUserById, isAccountActive } = require('../models/userModel');

/**
 * Reads "Authorization: Bearer <token>", verifies it and puts { id, email, role }
 * on req.user. The account is re-read from the database on each request, so
 * turning an account off or changing its role takes effect at once.
 */
const verifyToken = async (req, res, next) => {
    const authHeader = req.headers.authorization || '';

    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    let payload;
    try {
        payload = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
    } catch (error) {
        const message = error.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid token';
        return res.status(401).json({ success: false, message });
    }

    // Routers behind the global check call this again; one lookup is enough.
    if (req.user?.id === payload.id) return next();

    try {
        const user = await findUserById(payload.id);
        if (!user || !isAccountActive(user)) {
            return res.status(401).json({ success: false, message: 'This account is not active' });
        }
        req.user = { ...payload, email: user.email, role: user.role };
        return next();
    } catch (error) {
        return next(error);
    }
};

module.exports = verifyToken;
