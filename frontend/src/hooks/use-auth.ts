/**
 * Authentication + role state, backed by the Go Bill API (`../backend`).
 *
 * - `signIn` calls POST /api/auth/login and stores the JWT
 *   (localStorage with "Remember me", otherwise sessionStorage).
 * - On load the stored session is shown immediately, then re-checked with
 *   GET /api/auth/me so a disabled account or changed role takes effect.
 * - Every page reads auth only through this hook and `RoleGuard`.
 *
 * Company / branch are still a single placeholder until the backend exposes
 * companies (see docs/).
 */
import { useEffect, useState, useCallback } from "react";
import { isRole, type Role } from "@/lib/auth/roles";
import {
  api,
  ApiError,
  AUTH_EVENT,
  readStoredAuth,
  writeStoredAuth,
  type ApiUser,
  type StoredAuth,
} from "@/lib/api-client";

/** Editable profile details — never contains a password. */
export type AdminProfile = {
  id: string;
  full_name: string;
  email: string;
  username: string;
  phone: string;
  avatar_url: string | null;
};

export type DemoUser = {
  id: string;
  email: string;
  role: Role;
  user_metadata: { full_name: string };
};

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  current_company_id: string | null;
  current_branch_id: string | null;
};

export type Company = {
  id: string;
  name: string;
  legal_name: string | null;
  gstin: string | null;
  city: string | null;
  state: string | null;
  currency: string;
};

export type Branch = {
  id: string;
  company_id: string;
  name: string;
  code: string | null;
  is_primary: boolean;
};

export type Membership = {
  id: string;
  company_id: string;
  branch_id: string | null;
  role: "owner" | "admin" | "manager" | "staff" | "viewer";
  company: Company | null;
};

// Placeholder until companies come from the backend.
const DEFAULT_COMPANY: Company = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "GoBill Demo Pvt Ltd",
  legal_name: "GoBill Demo Private Limited",
  gstin: "27AAACG1234F1Z5",
  city: "Mumbai",
  state: "Maharashtra",
  currency: "INR",
};

const DEFAULT_BRANCH: Branch = {
  id: "demo-branch",
  company_id: DEFAULT_COMPANY.id,
  name: "Head Office",
  code: "HO",
  is_primary: true,
};

const MEMBERSHIP_ROLE: Record<Role, Membership["role"]> = {
  ADMIN: "owner",
  DEALER: "manager",
  REFERRAL: "viewer",
  STAFF: "staff",
  USER: "viewer",
};

const EMPTY_PROFILE: AdminProfile = {
  id: "",
  full_name: "",
  email: "",
  username: "",
  phone: "",
  avatar_url: null,
};

/** Backend roles are "Admin", "Dealer", ...; the app uses "ADMIN", "DEALER", ... */
function toRole(value: string | undefined): Role | null {
  const upper = value?.toUpperCase();
  return isRole(upper) ? upper : null;
}

function toProfile(user: ApiUser): AdminProfile {
  return {
    id: String(user.id),
    full_name: user.full_name,
    email: user.email,
    username: user.user_name ?? user.login_id ?? user.email.split("@")[0],
    phone: user.mobile ?? "",
    avatar_url: user.profile_photo_url,
  };
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

// One /me check per page load, shared by every component using the hook.
// Until it finishes, `loading` stays true so a tampered or revoked session
// never renders a protected page.
let verifyPromise: Promise<void> | null = null;
let verified = false;

function verifySession(): Promise<void> {
  if (verifyPromise) return verifyPromise;
  verifyPromise = (async () => {
    const stored = readStoredAuth();
    if (!stored) return;
    try {
      const { user } = await api<{ user: ApiUser }>("/api/auth/me");
      const latest = readStoredAuth();
      if (latest?.token === stored.token) writeStoredAuth({ token: stored.token, user });
    } catch (error) {
      // 401 already cleared the session; keep it if the server is just unreachable.
      if (error instanceof ApiError && error.status === 401) writeStoredAuth(null);
    }
  })().finally(() => {
    verified = true;
  });
  return verifyPromise;
}

type AuthState = {
  user: DemoUser | null;
  role: Role | null;
  isAuthenticated: boolean;
  profile: Profile | null;
  /** Editable profile of the signed-in account. */
  adminProfile: AdminProfile;
  company: Company | null;
  branch: Branch | null;
  memberships: Membership[];
  loading: boolean;
  /** The signed-in account's own record ids, used in portal API URLs. */
  portal: { dealerId: number | null; referralId: number | null; customerId: number | null };
  signIn: (
    identifier: string,
    password: string,
    remember?: boolean,
  ) => Promise<{ error: string | null; role: Role | null }>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  switchCompany: (companyId: string) => Promise<void>;
  updateAdminProfile: (patch: Partial<AdminProfile>) => Promise<void>;
  /** Returns an error message, or null on success. */
  changePassword: (current: string, next: string) => Promise<string | null>;
};

export function useAuth(): AuthState {
  const [session, setSession] = useState<StoredAuth | null>(null);
  const [loading, setLoading] = useState(true);

  const sync = useCallback(() => {
    setSession(readStoredAuth());
    if (verified) setLoading(false);
  }, []);

  useEffect(() => {
    sync();
    void verifySession().then(sync);
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const refresh = useCallback(async () => {
    verifyPromise = null;
    await verifySession();
    sync();
  }, [sync]);

  const signIn = useCallback(async (identifier: string, password: string, remember = true) => {
    try {
      const data = await api<{ token: string; user: ApiUser }>("/api/auth/login", {
        method: "POST",
        auth: false,
        body: { identifier: identifier.trim(), password },
      });
      const role = toRole(data.user.role);
      if (!role) return { error: "This account has no portal access", role: null };
      verified = true;
      writeStoredAuth({ token: data.token, user: data.user }, remember);
      return { error: null, role };
    } catch (error) {
      return { error: errorMessage(error, "Invalid credentials"), role: null };
    }
  }, []);

  const signOut = useCallback(async () => {
    writeStoredAuth(null);
  }, []);

  const switchCompany = useCallback(async () => {
    /* single company until the backend exposes companies */
  }, []);

  const updateAdminProfile = useCallback(async (patch: Partial<AdminProfile>) => {
    const stored = readStoredAuth();
    if (!stored) throw new Error("Not signed in");
    const { user } = await api<{ user: ApiUser }>("/api/auth/me", {
      method: "PUT",
      body: {
        full_name: patch.full_name,
        user_name: patch.username,
        mobile: patch.phone,
        profile_photo_url: patch.avatar_url ?? undefined,
      },
    });
    // Keep fields only GET /me returns (dealer_id, ...).
    writeStoredAuth({ token: stored.token, user: { ...stored.user, ...user } });
  }, []);

  const changePassword = useCallback(async (current: string, next: string) => {
    try {
      await api("/api/auth/change-password", {
        method: "POST",
        body: { current_password: current, new_password: next },
      });
      return null;
    } catch (error) {
      return errorMessage(error, "Could not change password");
    }
  }, []);

  const role = toRole(session?.user.role);
  const signedIn = Boolean(session && role);
  const profileState = session ? toProfile(session.user) : EMPTY_PROFILE;

  const user: DemoUser | null =
    signedIn && role
      ? {
          id: profileState.id,
          email: profileState.email,
          role,
          user_metadata: { full_name: profileState.full_name },
        }
      : null;

  const profile: Profile | null = signedIn
    ? {
        id: profileState.id,
        full_name: profileState.full_name,
        email: profileState.email,
        phone: profileState.phone,
        avatar_url: profileState.avatar_url,
        current_company_id: DEFAULT_COMPANY.id,
        current_branch_id: DEFAULT_BRANCH.id,
      }
    : null;

  const memberships: Membership[] =
    signedIn && role
      ? [
          {
            id: "default-membership",
            company_id: DEFAULT_COMPANY.id,
            branch_id: DEFAULT_BRANCH.id,
            role: MEMBERSHIP_ROLE[role],
            company: DEFAULT_COMPANY,
          },
        ]
      : [];

  return {
    user,
    role: signedIn ? role : null,
    isAuthenticated: signedIn,
    profile,
    adminProfile: profileState,
    company: signedIn ? DEFAULT_COMPANY : null,
    branch: signedIn ? DEFAULT_BRANCH : null,
    memberships,
    loading,
    portal: {
      dealerId: (signedIn && session?.user.dealer_id) || null,
      referralId: (signedIn && session?.user.referral_id) || null,
      customerId: (signedIn && session?.user.customer_id) || null,
    },
    signIn,
    signOut,
    refresh,
    switchCompany,
    updateAdminProfile,
    changePassword,
  };
}
