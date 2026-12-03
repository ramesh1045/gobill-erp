const env = require('./config/env');

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

require('./config/db');

const verifyToken = require('./middlewares/authMiddleware');
const authorizeRoles = require('./middlewares/roleMiddleware');
const { SELF, ANY, protectedRoutes } = require('./config/routes');
const { startAutoBackup } = require('./services/autoBackupService');

const authRoutes = require('./routes/authRoutes');
const paymentWebhookRoutes = require('./routes/paymentWebhookRoutes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
app.use(
    cors({
        origin(origin, callback) {
            // Allow tools without an Origin header (curl, Postman, server-to-server).
            if (!origin || env.CORS_ORIGINS.includes(origin)) return callback(null, true);
            return callback(new Error(`Origin ${origin} is not allowed by CORS`));
        },
        credentials: true,
    })
);

// Razorpay needs the raw body to verify its signature, so this must be
// registered before express.json().
app.use('/api/payment/webhook', paymentWebhookRoutes);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ── Public endpoints ─────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({ success: true, message: 'Go Bill ERP API is running' });
});

app.get('/health', (req, res) => {
    res.json({ success: true, status: 'OK', message: 'GoBill ERP API is running' });
});

// /api/auth protects its own private endpoints (/me, /admin, ...).
app.use('/api/auth', authRoutes);

// ── Everything below needs a valid token ─────────────────────────────────
app.use('/api', verifyToken);

const isRead = (method) => method === 'GET' || method === 'HEAD';

const accessFor = ({ roles, readRoles }) => {
    if (roles === SELF || roles === ANY) return null;

    const writeGuard = authorizeRoles(roles);
    if (!readRoles) return writeGuard;

    const readGuard = authorizeRoles(readRoles);
    return (req, res, next) => (isRead(req.method) ? readGuard : writeGuard)(req, res, next);
};

for (const route of protectedRoutes) {
    const guard = accessFor(route);
    if (guard) app.use(route.path, guard, route.router);
    else app.use(route.path, route.router);
}

// ── 404 and error handling ───────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.message && err.message.includes('not allowed by CORS')) {
        return res.status(403).json({ success: false, message: err.message });
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
    }

    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ success: false, message: 'Uploaded file is too large' });
    }

    console.error(`[${req.method} ${req.originalUrl}]`, err);

    const status = err.status || err.statusCode || 500;
    return res.status(status).json({
        success: false,
        message: status === 500 && env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    });
});

if (require.main === module) {
    app.listen(env.PORT, () => {
        console.log(`Server running on port ${env.PORT}`);
        startAutoBackup();
    });
}

module.exports = app;
