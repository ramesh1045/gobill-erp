/**
 * API route map with access rules.
 *
 * Every route here sits behind `verifyToken` (see server.js). `roles` limits
 * who may call it on top of that:
 *   - SELF      → the route file checks roles itself, per endpoint
 *   - ANY       → any signed-in user
 *   - an array  → only these roles
 * `readRoles` (optional) lets extra roles call GET endpoints only, e.g. every
 * user can read tariff plans but only Admin can change them.
 *
 * Mount order matters: more specific paths (/api/staff/leads) must come
 * before the general one (/api/staff).
 *
 * NOTE: most controllers below do not filter by req.user yet, so a role that
 * gets access sees all rows. That is why business data is limited to
 * Admin/Staff for now. Open a route to Dealer/Referral/User only after its
 * controller filters by the signed-in user.
 *
 * Portal routes (Dealer/Referral/User) find the caller's own dealer,
 * referral-profile or customer record with middlewares/portalScope.js:
 * `router.param('dealerId', ownRecordParam('dealer'))` rejects another
 * dealer's id, and `attachOwnRecord(kind)` puts the caller's id on req.portal.
 */

const ROLES = Object.freeze({
  ADMIN: 'Admin',
  DEALER: 'Dealer',
  REFERRAL: 'Referral',
  STAFF: 'Staff',
  USER: 'User',
});

const SELF = 'SELF';
const ANY = 'ANY';
const { ADMIN, DEALER, REFERRAL, STAFF, USER } = ROLES;

const ADMIN_ONLY = [ADMIN];
const ADMIN_STAFF = [ADMIN, STAFF];
const EVERYONE = [ADMIN, DEALER, REFERRAL, STAFF, USER];

const r = (name) => require(`../routes/${name}`);

const protectedRoutes = [
  // ── Portals that check roles per endpoint ────────────────────────────
  { path: '/api/dealers', router: r('dealersRoutes'), roles: SELF },
  { path: '/api/dealers', router: r('dealerDashboardRoutes'), roles: SELF },
  { path: '/api/referrals', router: r('referralsRoutes'), roles: SELF },
  { path: '/api/referrals', router: r('referralProfileRoutes'), roles: SELF },
  { path: '/api/referral-profiles', router: r('referralProfileRoutes'), roles: SELF },
  { path: '/api/referral-dashboard', router: r('referralDashboardRoutes'), roles: SELF },
  { path: '/api/profile', router: r('userProfileRoutes'), roles: SELF },
  { path: '/api/user', router: r('userVendorRoutes'), roles: SELF },
  { path: '/api/subscription', router: r('subscriptionRoutes'), roles: SELF },
  { path: '/api/backup-tariff', router: r('backupTariffRoutes'), roles: SELF },

  // ── Staff workspace ───────────────────────────────────────────────────
  { path: '/api/staff/leads', router: r('leadRoutes'), roles: ADMIN_STAFF },
  { path: '/api/staff/deals', router: r('dealsRoutes'), roles: ADMIN_STAFF },
  { path: '/api/staff/attendance', router: r('attendanceRoutes'), roles: ADMIN_STAFF },
  { path: '/api/staff/performance', router: r('performanceRoutes'), roles: ADMIN_STAFF },
  { path: '/api/staff/dashboard', router: r('staffDashboardRoutes'), roles: ADMIN_STAFF },
  { path: '/api/staff/settings', router: r('staffSettingsRoutes'), roles: SELF },
  { path: '/api/staff', router: r('staffRoutes'), roles: SELF },
  { path: '/api/followups', router: r('followUpRoutes'), roles: ADMIN_STAFF },
  { path: '/api/calllogs', router: r('callLogRoutes'), roles: ADMIN_STAFF },
  { path: '/api/tasks', router: r('taskRoutes'), roles: ADMIN_STAFF },
  { path: '/api/sales-team', router: r('salesTeamRoutes'), roles: ADMIN_STAFF },

  // ── ERP: billing, inventory, purchase, production ─────────────────────
  { path: '/api/invoices', router: r('invoiceRoutes'), roles: ADMIN_STAFF },
  { path: '/api/estimates', router: r('estimateRoutes'), roles: ADMIN_STAFF },
  { path: '/api/payments', router: r('paymentRoutes'), roles: ADMIN_STAFF },
  { path: '/api/billing', router: r('billingRoutes'), roles: ADMIN_STAFF },
  { path: '/api/customers', router: r('customerRoutes'), roles: ADMIN_STAFF },
  { path: '/api/products', router: r('productRoutes'), roles: ADMIN_STAFF },
  { path: '/api/categories', router: r('categoryRoutes'), roles: ADMIN_STAFF },
  { path: '/api/stock', router: r('stockRoutes'), roles: ADMIN_STAFF },
  { path: '/api/barcodes', router: r('barcodeRoutes'), roles: ADMIN_STAFF },
  { path: '/api/inventory', router: r('inventoryRoutes'), roles: ADMIN_STAFF },
  { path: '/api/sales', router: r('salesRoutes'), roles: ADMIN_STAFF },
  { path: '/api/retailers', router: r('retailerRoutes'), roles: ADMIN_STAFF },
  { path: '/api/suppliers', router: r('supplierRoutes'), roles: ADMIN_STAFF },
  { path: '/api/warehouses', router: r('warehouseRoutes'), roles: ADMIN_STAFF },
  { path: '/api/purchases', router: r('purchaseRoutes'), roles: ADMIN_STAFF },
  { path: '/api/production', router: r('productionRoutes'), roles: ADMIN_STAFF },
  { path: '/api/vendor-purchase-orders', router: r('vendorPurchaseOrderRoutes'), roles: ADMIN_STAFF },
  { path: '/api/vendor-deliveries', router: r('vendorDeliveryRoutes'), roles: ADMIN_STAFF },
  { path: '/api/vendor-payments', router: r('vendorPaymentRoutes'), roles: ADMIN_STAFF },
  { path: '/api/vendor-statements', router: r('vendorStatementRoutes'), roles: ADMIN_STAFF },

  // ── Admin console ─────────────────────────────────────────────────────
  { path: '/api/users', router: r('userRoutes'), roles: ADMIN_ONLY },
  { path: '/api/branches', router: r('branchRoutes'), roles: ADMIN_ONLY },
  { path: '/api/activation-center', router: r('activationCenterRoutes'), roles: ADMIN_ONLY },
  { path: '/api/dealer-referral-codes', router: r('dealerreferralCodeRoutes'), roles: ADMIN_ONLY },
  { path: '/api/dealer-commissions', router: r('dealerCommissionRoutes'), roles: ADMIN_ONLY },
  { path: '/api/referral-commissions', router: r('referralCommissionRoutes'), roles: ADMIN_ONLY },
  { path: '/api/referral-bank', router: r('referralBankRoutes'), roles: ADMIN_ONLY },
  { path: '/api/signups', router: r('signupRoutes'), roles: ADMIN_ONLY },
  { path: '/api/dealer-approvals', router: r('dealerApprovalsRoutes'), roles: ADMIN_ONLY },
  { path: '/api/payouts', router: r('payoutRoutes'), roles: ADMIN_ONLY },
  { path: '/api/bank-account-transfer', router: r('bankAccountTransferRoutes'), roles: ADMIN_ONLY },
  { path: '/api/offer-management', router: r('offerManagementRoutes'), roles: ADMIN_ONLY },
  { path: '/api/licenses', router: r('licenseRoutes'), roles: ADMIN_ONLY },
  { path: '/api/customaddon', router: r('customaddonRoutes'), roles: ADMIN_ONLY },
  { path: '/api/accounts', router: r('accountsRoutes'), roles: ADMIN_ONLY },
  { path: '/api/modules', router: r('moduleRoutes'), roles: ADMIN_ONLY },
  { path: '/api/migrations', router: r('migrationRoutes'), roles: ADMIN_ONLY },
  { path: '/api/audit-logs', router: r('auditLogsRoutes'), roles: ADMIN_ONLY },
  { path: '/api/backups', router: r('backupRoutes'), roles: ADMIN_ONLY },
  { path: '/api/backup-status', router: r('backupStatusRoutes'), roles: ADMIN_ONLY },
  { path: '/api/backup-settings', router: r('backupSettingsRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports/sales', router: r('salesReportRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports/gst', router: r('gstReportRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports/dealers', router: r('dealerReportRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports/staff', router: r('staffReportRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports/dashboard', router: r('dashboardAnalyticsRoutes'), roles: ADMIN_ONLY },
  { path: '/api/reports', router: r('reportsRoutes'), roles: ADMIN_ONLY },

  // ── Shared: readable by every signed-in user ──────────────────────────
  { path: '/api/tariff-plans', router: r('tariffPlansRoutes'), roles: ADMIN_ONLY, readRoles: EVERYONE },
  { path: '/api/software', router: r('softwareRoutes'), roles: ADMIN_ONLY, readRoles: EVERYONE },
  // Portal modules scoped to the caller's own rows (middlewares/portalScope.js):
  // support tickets by created_by, feature requests by referral profile,
  // add-on requests by the customers the caller may see.
  { path: '/api/support-tickets', router: r('supportTicketRoutes'), roles: ANY },
  { path: '/api/feature-requests', router: r('featureRequestRoutes'), roles: [ADMIN, STAFF, REFERRAL] },
  { path: '/api/customer-addon-requests', router: r('customerAddonRequestRoutes'), roles: ANY },
  // Notifications are placeholder handlers (no database yet) that return empty
  // lists. Wire notificationController in with per-recipient filtering before
  // they return real data.
  { path: '/api/notifications', router: r('notificationRoutes'), roles: ADMIN_STAFF, readRoles: EVERYONE },
];

module.exports = { ROLES, SELF, ANY, protectedRoutes };
