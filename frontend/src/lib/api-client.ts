/**
 * Client for the Go Bill backend (`../backend`). Every call sends the signed-in
 * user's JWT. A 401 clears the session so RoleGuard sends the user to login.
 */

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:5000").replace(/\/$/, "");

const TOKEN_KEY = "gobill.auth.session.v1";
export const AUTH_EVENT = "gobill-auth";

export type ApiUser = {
  id: number;
  full_name: string;
  email: string;
  role: string;
  user_name: string | null;
  login_id: string | null;
  mobile: string | null;
  profile_photo_url: string | null;
  /** The caller's own record id, used in portal URLs (`/api/dealers/:dealerId/...`). */
  dealer_id?: number | null;
  referral_id?: number | null;
  customer_id?: number | null;
};

export type StoredAuth = { token: string; user: ApiUser };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

function storages(): Storage[] {
  if (typeof window === "undefined") return [];
  return [window.localStorage, window.sessionStorage];
}

export function readStoredAuth(): StoredAuth | null {
  for (const store of storages()) {
    const raw = store.getItem(TOKEN_KEY);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as StoredAuth;
      if (parsed?.token && parsed?.user) return parsed;
    } catch {
      /* ignore broken entry */
    }
  }
  return null;
}

/** Saves (or with `null`, clears) the session. `remember` keeps it across browser restarts. */
export function writeStoredAuth(auth: StoredAuth | null, remember?: boolean) {
  if (typeof window === "undefined") return;
  // Keep the session in whichever store it was in unless told otherwise.
  const wasRemembered = window.localStorage.getItem(TOKEN_KEY) !== null;
  for (const store of storages()) store.removeItem(TOKEN_KEY);
  if (auth) {
    const store = (remember ?? wasRemembered) ? window.localStorage : window.sessionStorage;
    store.setItem(TOKEN_KEY, JSON.stringify(auth));
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}

type Options = Omit<RequestInit, "body"> & { body?: unknown; auth?: boolean };

/** Calls `${API_URL}${path}` and returns the parsed JSON body. Throws ApiError on failure. */
export async function api<T = unknown>(
  path: string,
  { body, auth = true, headers, ...init }: Options = {},
): Promise<T> {
  const token = auth ? readStoredAuth()?.token : undefined;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check that the backend is running.", 0);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) writeStoredAuth(null);
    const message = data?.errors?.[0]?.msg ?? data?.message ?? `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data);
  }
  return data as T;
}
