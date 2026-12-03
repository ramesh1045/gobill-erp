const express = require('express');

const router = express.Router();

const {
    register,
    login,
    getCurrentUser,
    updateCurrentUser,
    changePassword
} = require('../controllers/authController');

const verifyToken =
    require('../middlewares/authMiddleware');

const authorizeRoles =
    require('../middlewares/roleMiddleware');

const {
    body
} = require('express-validator');

const validateRequest =
    require('../middlewares/validationMiddleware');

const {
    loginLimiter,
    passwordChangeLimiter,
    registerLimiter
} = require('../middlewares/rateLimiter');


// ==========================================
// REGISTER
// ==========================================

router.post(
    '/register',

    registerLimiter,

    body('full_name')
        .trim()
        .notEmpty()
        .withMessage(
            'Full name is required'
        ),

    body('email')
        .trim()
        .isEmail()
        .withMessage(
            'Valid email is required'
        )
        .normalizeEmail(),

    body('password')
        .matches(
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/
        )
        .withMessage(
            'Password must contain uppercase, lowercase, number, special character and be at least 8 characters'
        ),

    validateRequest,

    register
);


// ==========================================
// LOGIN
// ==========================================

router.post(
    '/login',

    loginLimiter,

    // Email or login ID. Not normalised, so dots and case in the
    // address are matched as stored (lookup is case-insensitive).
    body(['identifier', 'email'])
        .optional()
        .trim(),

    body()
        .custom((value) => Boolean(value?.identifier || value?.email))
        .withMessage(
            'Email or login ID is required'
        ),

    body('password')
        .notEmpty()
        .withMessage(
            'Password is required'
        ),

    validateRequest,

    login
);


// ==========================================
// CURRENT USER
// ==========================================

router.get(
    '/me',
    verifyToken,
    getCurrentUser
);

router.put(
    '/me',
    verifyToken,
    body('full_name').optional().trim().notEmpty().isLength({ max: 100 }),
    body('user_name').optional().trim().isLength({ max: 150 }),
    body('mobile').optional().trim().isLength({ max: 20 }),
    body('profile_photo_url').optional().trim(),
    validateRequest,
    updateCurrentUser
);

router.post(
    '/change-password',
    verifyToken,
    passwordChangeLimiter,
    body('current_password').notEmpty().withMessage('Current password is required'),
    body('new_password').notEmpty().withMessage('New password is required'),
    validateRequest,
    changePassword
);


// ==========================================
// ADMIN
// ==========================================

router.get(
    '/admin',
    verifyToken,
    authorizeRoles('Admin'),
    (req, res) => {

        res.json({
            message: 'Welcome Admin',
            user: req.user
        });

    }
);


// ==========================================
// DEALER
// ==========================================

router.get(
    '/dealer',
    verifyToken,
    authorizeRoles('Dealer'),
    (req, res) => {

        res.json({
            message: 'Welcome Dealer',
            user: req.user
        });

    }
);


// ==========================================
// STAFF
// ==========================================

router.get(
    '/staff',
    verifyToken,
    authorizeRoles('Staff'),
    (req, res) => {

        res.json({
            message: 'Welcome Staff',
            user: req.user
        });

    }
);


// ==========================================
// USER AREA
// ==========================================

router.get(
    '/user',
    verifyToken,
    authorizeRoles(
        'User',
        'Admin',
        'Dealer',
        'Staff'
    ),
    (req, res) => {

        res.json({
            message: 'Welcome User Area',
            user: req.user
        });

    }
);


module.exports = router;