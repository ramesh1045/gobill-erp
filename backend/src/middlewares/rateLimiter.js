const rateLimit =
    require('express-rate-limit');


// 10 failed sign-ins per IP per 15 minutes. Successful sign-ins are not
// counted, so an office sharing one IP is not locked out by normal use.
const loginLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max: 10,

        skipSuccessfulRequests: true,

        standardHeaders: true,

        legacyHeaders: false,

        message: {
            success: false,
            message:
                'Too many login attempts. Please try again later.'
        }
    });


// Separate budget for password changes (wrong current password guesses).
const passwordChangeLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max: 10,

        skipSuccessfulRequests: true,

        standardHeaders: true,

        legacyHeaders: false,

        message: {
            success: false,
            message:
                'Too many password change attempts. Please try again later.'
        }
    });


// Public sign-up: 10 per IP per hour.
const registerLimiter =
    rateLimit({
        windowMs: 60 * 60 * 1000,
        max: 10,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message: 'Too many registrations. Please try again later.'
        }
    });


module.exports = {
    registerLimiter,
    loginLimiter,
    passwordChangeLimiter
};
