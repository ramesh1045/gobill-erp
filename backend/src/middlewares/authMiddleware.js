const jwt = require('jsonwebtoken');

/**
 * Reads "Authorization: Bearer <token>", verifies it and puts the decoded
 * payload ({ id, email, role }) on req.user.
 */
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization || '';

    if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    try {
        req.user = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
        return next();
    } catch (error) {
        const message = error.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid token';
        return res.status(401).json({ success: false, message });
    }
};

module.exports = verifyToken;
