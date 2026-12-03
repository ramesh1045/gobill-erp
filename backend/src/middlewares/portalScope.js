/**
 * Portal ownership: which dealer / referral / customer record belongs to the
 * signed-in account, and guards that stop one account from reading another's
 * data by changing an id in the URL.
 *
 * Records are linked through `user_id` (migration 013). A Dealer or Referral
 * account that is not linked yet is linked on first use by matching email,
 * because those accounts are created by an Admin. Customers are only linked
 * explicitly (anyone can register a User account with any email).
 */
const pool = require('../config/db');

const KINDS = {
    dealer: { table: 'dealers', role: 'Dealer', linkByEmail: true },
    // The Referral portal works on referral_profiles (referral_commissions.referrer_id points here).
    referral: { table: 'referral_profiles', role: 'Referral', linkByEmail: true },
    customer: { table: 'customers', role: 'User', linkByEmail: false },
};

/** Returns the id of the `kind` record owned by `user`, or null. */
async function findOwnRecordId(kind, user) {
    const { table, role, linkByEmail } = KINDS[kind];
    if (!user || user.role !== role) return null;

    const linked = await pool.query(`SELECT id FROM ${table} WHERE user_id = $1 LIMIT 1`, [user.id]);
    if (linked.rows.length) return linked.rows[0].id;
    if (!linkByEmail || !user.email) return null;

    // First use: claim the unlinked record with this account's email.
    const claimed = await pool.query(
        `UPDATE ${table} SET user_id = $1
          WHERE id = (SELECT id FROM ${table}
                       WHERE user_id IS NULL AND lower(email) = lower($2)
                       ORDER BY id LIMIT 1)
          RETURNING id`,
        [user.id, user.email]
    );
    return claimed.rows[0]?.id ?? null;
}

/** The signed-in account's own ids, e.g. { dealer_id: 3 }. Used by GET /api/auth/me. */
async function portalIds(user) {
    const ids = {};
    for (const kind of Object.keys(KINDS)) {
        if (KINDS[kind].role === user?.role) ids[`${kind}_id`] = await findOwnRecordId(kind, user);
    }
    return ids;
}

const forbidden = (res, message) => res.status(403).json({ success: false, message });

/**
 * `router.param` handler: the URL id must be the signed-in account's own
 * record. Roles in `bypassRoles` (e.g. Admin) may open any id.
 *
 *   router.param('dealerId', ownRecordParam('dealer'));
 */
function ownRecordParam(kind, { bypassRoles = ['Admin'] } = {}) {
    return async (req, res, next, value) => {
        try {
            if (bypassRoles.includes(req.user?.role)) return next();

            const ownId = await findOwnRecordId(kind, req.user);
            if (!ownId) return forbidden(res, `No ${kind} profile is linked to this account`);
            if (String(ownId) !== String(value)) return forbidden(res, `You can only access your own ${kind} data`);

            req.portal = { ...req.portal, [`${kind}Id`]: ownId };
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

/**
 * Middleware: puts the signed-in account's own record id on
 * `req.portal.<kind>Id` (null for roles that do not own one). Controllers use
 * it to force their filters to the caller's own rows.
 */
function attachOwnRecord(kind) {
    return async (req, res, next) => {
        try {
            const ownId = await findOwnRecordId(kind, req.user);
            req.portal = { ...req.portal, [`${kind}Id`]: ownId };
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

/**
 * `router.param` handler for a customer id: Admin and Staff may open any
 * customer, a Dealer only their own customers, a User only their own record.
 */
function customerAccessParam() {
    return async (req, res, next, value) => {
        try {
            const role = req.user?.role;
            if (role === 'Admin' || role === 'Staff') return next();

            if (role === 'Dealer') {
                const dealerId = await findOwnRecordId('dealer', req.user);
                const { rowCount } = dealerId
                    ? await pool.query('SELECT 1 FROM customers WHERE id = $1 AND dealer_id = $2', [value, dealerId])
                    : { rowCount: 0 };
                if (rowCount) return next();
            } else if (role === 'User') {
                const customerId = await findOwnRecordId('customer', req.user);
                if (customerId && String(customerId) === String(value)) return next();
            }
            return forbidden(res, 'You can only access your own customers');
        } catch (error) {
            return next(error);
        }
    };
}

/**
 * `router.param` handler for a row id: roles in `bypassRoles` may open any
 * row; a role listed in `owners` may open a row only when `table.<column>`
 * equals their own record id (from `kind`, or a custom `ownValue(req)`);
 * everyone else gets 403. A row that is not theirs answers 404, so ids of
 * other accounts' rows are not confirmed.
 *
 *   router.param('id', ownedRowParam({
 *       table: 'feature_requests',
 *       owners: { Referral: { column: 'referral_id', kind: 'referral' } },
 *   }));
 */
function ownedRowParam({ table, owners, bypassRoles = ['Admin', 'Staff'], notFound = 'Not found' }) {
    return async (req, res, next, value) => {
        try {
            const role = req.user?.role;
            if (bypassRoles.includes(role)) return next();

            const rule = owners[role];
            if (!rule) return forbidden(res, 'You do not have access to this record');

            const ownValue = rule.ownValue ? await rule.ownValue(req) : await findOwnRecordId(rule.kind, req.user);
            if (ownValue == null) return forbidden(res, 'No profile is linked to this account');

            const { rowCount } = await pool.query(
                `SELECT 1 FROM ${table} WHERE id::text = $1 AND ${rule.column}::text = $2::text`,
                [String(value), String(ownValue)]
            );
            if (!rowCount) return res.status(404).json({ success: false, message: notFound });

            req.portal = { ...req.portal, [`${rule.kind ?? 'owner'}Id`]: ownValue };
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

/**
 * SQL condition limiting `<alias>.*` (a customers row) to the customers the
 * caller may see. Admin/Staff: all. Dealer: their customers. Referral:
 * customers carrying their referral code. User: their own record. Anyone
 * else, or an account with no linked profile: none.
 *
 *   const scope = await visibleCustomersSql(req, 'c', values.length + 1);
 *   if (scope.value !== undefined) values.push(scope.value);
 *   where.push(scope.sql);
 *
 * Returns { sql, value } where `value` is undefined when no parameter is used.
 */
async function visibleCustomersSql(req, alias, paramIndex) {
    const role = req.user?.role;
    if (role === 'Admin' || role === 'Staff') return { sql: 'TRUE', value: undefined };

    if (role === 'Dealer') {
        const id = await findOwnRecordId('dealer', req.user);
        if (id) return { sql: `${alias}.dealer_id = $${paramIndex}`, value: id };
    } else if (role === 'Referral') {
        const id = await findOwnRecordId('referral', req.user);
        const code = id && (await pool.query('SELECT referral_code FROM referral_profiles WHERE id = $1', [id])).rows[0]?.referral_code;
        if (code) return { sql: `${alias}.referral_code = $${paramIndex}`, value: code };
    } else if (role === 'User') {
        const id = await findOwnRecordId('customer', req.user);
        if (id) return { sql: `${alias}.id = $${paramIndex}`, value: id };
    }
    return { sql: 'FALSE', value: undefined };
}

module.exports = {
    findOwnRecordId,
    portalIds,
    ownRecordParam,
    attachOwnRecord,
    customerAccessParam,
    ownedRowParam,
    visibleCustomersSql,
};
