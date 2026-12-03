/**
 * Role definitions and where each role lands.
 *
 * Sign-in goes through the backend (`useAuth` -> POST /api/auth/login), which
 * returns "Admin", "Dealer", ...; `useAuth` maps them to these values.
 */

export type Role = "ADMIN" | "DEALER" | "REFERRAL" | "STAFF" | "USER";

export const ROLES: Role[] = ["ADMIN", "DEALER", "REFERRAL", "STAFF", "USER"];

/** Where each role lands after login, and where it is sent back to on a
 *  forbidden route. */
export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  DEALER: "/dashboard/dealer",
  REFERRAL: "/dashboard/referral",
  STAFF: "/dashboard/staff",
  USER: "/dashboard/user",
};

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrator",
  DEALER: "Dealer",
  REFERRAL: "Referral Partner",
  STAFF: "Staff",
  USER: "Customer",
};

/** Login screen used for a given role / area. */
export const LOGIN_PATH = "/login";

/** Dedicated Dealer login — separate from Admin authentication. */
export const DEALER_LOGIN_PATH = "/login/dealer";

/** Admin console login. */
export const ADMIN_LOGIN_PATH = "/login/admin";

/** Which login screen a role signs in through. */
export const ROLE_LOGIN_PATH: Record<Role, string> = {
  ADMIN: ADMIN_LOGIN_PATH,
  DEALER: DEALER_LOGIN_PATH,
  REFERRAL: "/login/referral",
  STAFF: "/login/staff",
  USER: "/login/user",
};

/** Portal name shown on each role's dedicated login page. */
export const ROLE_PORTAL: Record<Role, string> = {
  ADMIN: "GoBill Admin Console",
  DEALER: "GoBill Dealer Portal",
  REFERRAL: "GoBill Referral Portal",
  STAFF: "GoBill Staff Portal",
  USER: "GoBill Customer Portal",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as string[]).includes(value);
}
