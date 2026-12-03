// Records who raised each support ticket, so a portal user sees only their
// own tickets (Admin/Staff see all). Existing tickets have no owner and are
// visible to Admin/Staff only.
module.exports = {
    name: '014_support_ticket_owner',
    version: 14,

    up: async (client) => {
        await client.query(`
            ALTER TABLE support_tickets
                ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS support_tickets_created_by_idx ON support_tickets (created_by)
        `);
    },
};
