 # Access Gateway

IMPORTANT: Fix and restructure the existing dashboard routing and role-based access system.

Do NOT redesign or remove any existing completed modules.

Do NOT delete existing dashboards.

Only fix the route structure, authentication flow, and role-based access.

====================================================

1. ADMIN ROUTING

The /admin route and all /admin/* routes must be accessible ONLY to Admin users.

Examples:

/admin
/admin/activation-center
/admin/users
/admin/dealers
/admin/staff
/admin/permissions
/admin/commission-management
/admin/bank-transfer-tracking
/admin/customer-follow-ups
/admin/license-management
/admin/offer-management
/admin/dealer-referral-codes
/admin/tariff-plans
/admin/custom-addons
/admin/audit-logs
/admin/notification-center
/admin/backup-center

When an Admin logs in:

Login → Admin Authentication → /admin

The Admin sidebar must show ONLY Admin-related navigation.

Do NOT show Dealer Dashboard, Referral Dashboard, Staff Dashboard, or normal User Dashboard inside the Admin area.

====================================================

2. DEALER ROUTING

Create a protected Dealer route structure:

/dashboard
/dashboard/dealer

The Dealer Dashboard must NOT appear under /admin.

Flow:

/dashboard → If not logged in → Show Login Page
Login as Dealer → Authenticate
Successful login → /dashboard/dealer

Only Dealer users can access:

/dashboard/dealer
/dashboard/dealer/customers
/dashboard/dealer/commissions
/dashboard/dealer/referrals
/dashboard/dealer/sales
/dashboard/dealer/follow-ups
/dashboard/dealer/licenses
/dashboard/dealer/offers
/dashboard/dealer/payouts
/dashboard/dealer/settings

Dealer settings should include:

- Profile
- Company Information
- Contact Details
- Bank Details
- Commission Information
- Notification Preferences
- Account Settings
- Change Password

Do not allow Dealer users to access /admin.

====================================================

3. REFERRAL ROUTING

Create:

/dashboard/referral

Flow:

/dashboard → If not logged in → Login Page
Login as Referral → /dashboard/referral

Referral users must only see their own:

- Referral Dashboard
- Referral Code
- Referred Customers
- Commission
- Payouts
- Follow-ups
- Offers
- Performance
- Profile & Settings

Do not place Referral pages inside /admin.

====================================================

4. STAFF ROUTING

Create:

/dashboard/staff

Flow:

/dashboard → If not logged in → Login Page
Login as Staff → /dashboard/staff

Staff navigation must contain only:

- Dashboard
- Leads
- Customers
- Follow-ups
- Call Logs
- Tasks
- Deal Closures
- Attendance
- Performance
- Settings

Do not allow Staff users to access Admin or Dealer data.

====================================================

5. NORMAL USER / CUSTOMER ROUTING

Create:

/dashboard/user

Flow:

/dashboard → If not logged in → Login Page
Login as User → /dashboard/user

Normal User navigation must only show:

- Dashboard
- Profile
- Subscription
- License
- Invoices
- Estimates
- Payments
- Add-ons
- Notifications
- Settings

====================================================

6. PROTECTED ROUTE BEHAVIOUR

Implement route protection.

If a user is NOT logged in:

Attempt to access:

/admin
/dashboard
/dashboard/dealer
/dashboard/referral
/dashboard/staff
/dashboard/user

Redirect to the appropriate Login Page.

After successful login, redirect based on role:

Admin → /admin
Dealer → /dashboard/dealer
Referral → /dashboard/referral
Staff → /dashboard/staff
User → /dashboard/user

====================================================

7. ROLE-BASED ACCESS CONTROL

Define roles:

- ADMIN
- DEALER
- REFERRAL
- STAFF
- USER

Each role must have:

- Role-based navigation
- Role-based routes
- Protected pages
- Unauthorized access handling

If a logged-in user tries to access another role's route:

Show an Unauthorized / Access Denied page and redirect them to their own dashboard.

Examples:

Dealer tries /admin → Redirect to /dashboard/dealer

User tries /dashboard/dealer → Redirect to /dashboard/user

Staff tries /admin → Redirect to /dashboard/staff

====================================================

8. LOGIN PAGE

Use the existing login design if one already exists.

Do not create a completely unrelated login UI.

The login page should support:

- Email / Username
- Password
- Remember Me
- Forgot Password
- Login Button

For now, use demo authentication and realistic demo accounts if real authentication is not connected yet.

====================================================

9. DEMO ROLE ACCOUNTS

Create demo login accounts only for frontend testing:

Admin:
admin@gobill.com

Dealer:
dealer@gobill.com

Referral:
referral@gobill.com

Staff:
staff@gobill.com

User:
user@gobill.com

Use a consistent demo password.

Clearly mark these as demo authentication data and structure the authentication logic so it can later be replaced with real Supabase authentication.

====================================================

10. SESSION HANDLING

Maintain the logged-in user role during the current browser session.

On refresh:

- Preserve the logged-in user session where appropriate.
- Load the correct role-based dashboard.
- Do not redirect a logged-in user back to the login page unnecessarily.

====================================================

11. EXISTING MODULE PRESERVATION

IMPORTANT:

Do not delete any completed dashboard.

Do not duplicate modules.

Move or connect existing:

- Dealer Dashboard
- Referral Dashboard
- Staff Dashboard
- User Dashboard

to their correct role-based routes.

The existing Admin Dashboard must remain at /admin.

Only Admin functionality should remain inside /admin/*.

====================================================

12. FRONTEND STRUCTURE

Prepare the routing and authentication system for future Supabase integration.

Keep authentication logic modular:

- Auth Context
- User Role
- Protected Route
- Role Guard
- Role-Based Redirect

Do not implement fake production security.

This is currently frontend demo authentication, structured for future real authentication and backend integration.

====================================================

FINAL VERIFICATION

After implementation verify:

1. /admin only opens Admin dashboard.
2. Dealer Dashboard is NOT visible inside /admin.
3. /dashboard opens Login if the user is not authenticated.
4. Admin login redirects to /admin.
5. Dealer login redirects to /dashboard/dealer.
6. Referral login redirects to /dashboard/referral.
7. Staff login redirects to /dashboard/staff.
8. User login redirects to /dashboard/user.
9. Each role sees only its own sidebar navigation.
10. Unauthorized routes cannot display another role's dashboard.
11. All existing modules remain intact.
12. No existing functionality is deleted.

Do not work on any new PDF modules in this task.

Only fix Authentication Flow, Role-Based Routing, Protected Routes, Role-Based Dashboards, and Role-Based Settings.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fe9b66ac-d2c8-4456-b04f-5f5903e31739).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
