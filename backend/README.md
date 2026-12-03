# Go Bill ERP: backend

REST API for Go Bill ERP. Node.js 20+, Express 5, PostgreSQL (`pg`), JWT auth.

## Run locally

```bash
npm install
cp .env.example .env        # fill in JWT_SECRET and DB_PASSWORD at least
npm run migrate             # after loading database/schema (see ../database/README.md)
npm run create-admin -- "Your Name" you@company.com "StrongPass@123"
npm run dev                 # http://localhost:5000
```

Check it is up: `GET /health`.

## Layout

```
src/
├── server.js            # app setup, public routes, auth gate, error handling
├── config/
│   ├── env.js           # all configuration, validated at startup
│   ├── db.js            # PostgreSQL pool
│   └── routes.js        # every API route + which roles may call it
├── middlewares/         # verifyToken, authorizeRoles, validation, rate limit
├── routes/              # one router per module
├── controllers/         # request handlers (SQL lives here)
├── services/            # email, SMS, WhatsApp, Razorpay, backups, commissions
└── migrations/          # numbered schema changes, run by `npm run migrate`
scripts/                 # migrate.js, create-admin.js
```

## Authentication and roles

- `POST /api/auth/register` creates a **User** with status `Pending`, who cannot sign in until an Admin approves it (`/api/signups`). Admins are created with `npm run create-admin`, and other roles via `POST /api/users` (Admin only).
- `POST /api/auth/login` takes `{ identifier, password }` (email or login ID) and returns a JWT. Accounts whose `status` is not `Active` (or `is_active = false`) get 403. Send it as `Authorization: Bearer <token>`. `GET`/`PUT /api/auth/me` reads and updates your own profile, `POST /api/auth/change-password` changes your password.
- Everything under `/api` except `/api/auth/*` and the Razorpay webhook requires a token.
- Role rules for each module are in `src/config/routes.js`. To change who can reach a module, edit that file and nothing else.

Roles: `Admin`, `Dealer`, `Referral`, `Staff`, `User`.

### Portal data: each account sees only its own

Dealer, Referral and User accounts are linked to their record through `user_id` on `dealers`, `referral_profiles` and `customers` (migration 013). Login and `GET /api/auth/me` return that id as `dealer_id`, `referral_id` or `customer_id`, and the portal URLs use it (`/api/dealers/:dealerId/...`, `/api/referral-dashboard/:referralId/...`).

`src/middlewares/portalScope.js` enforces it:

- `router.param('dealerId', ownRecordParam('dealer'))` returns 403 when the id in the URL is not the caller's own. Admin may open any id.
- `attachOwnRecord('referral')` puts the caller's id on `req.portal.referralId`, and the controller filters by it (see `backupTariffController`).
- `customerAccessParam()` lets Admin/Staff open any customer, a Dealer only their own customers, and a User only their own record.

Dealer and Referral accounts that are not linked yet are linked on first use by matching email, because an Admin creates those accounts. Customers are only linked explicitly, because anyone can register a User account with any email.

Shared modules are scoped the same way (Admin/Staff always see everything):

| Module | Who sees what |
|---|---|
| Support tickets | Everyone sees the tickets they raised (`support_tickets.created_by`, migration 014) |
| Feature requests | Referral: own requests, only for customers they referred. Status changes: Admin/Staff |
| Customer add-on requests | Dealer: their customers. Referral: customers with their referral code. User: own record (`visibleCustomersSql`). Approval: Admin/Staff |
| Notifications | Placeholder handlers with no database yet; everyone can read (empty lists), only Admin/Staff can write. Add per-recipient filtering when `notificationController` is wired in |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with auto-reload (nodemon) |
| `npm start` | Start for production |
| `npm run migrate` | Apply pending migrations in `src/migrations` |
| `npm run create-admin -- "Name" email password` | Create or promote an Admin |
| `npm run seed-dev-users -- "Pass@123"` | Development only: one account per role (admin@, dealer@, referral@, staff@, user@gobill.com) |

## Backups

The daily backup (`AUTO_BACKUP_CRON`, default 02:00) runs `pg_dump` into `src/backups/`, which is git-ignored. On Windows, set `PG_BIN_DIR` to the PostgreSQL `bin` folder.
