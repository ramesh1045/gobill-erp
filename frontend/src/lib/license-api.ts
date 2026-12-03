/* ---------------------------------------------------------------------------
 * License Management service layer.
 *
 * The UI never talks to storage directly — it calls this module. Today every
 * call resolves against the local demo collection passed in by the page, so
 * swapping to real endpoints later only means replacing the bodies below with
 * fetch()/server-function calls. The request/response shapes already mirror
 * the planned APIs:
 *
 *   License API            -> licenseApi.list / create / update / regenerate
 *   License Validation API -> licenseApi.validate
 *   Device Activation API  -> licenseApi.activateDevice / deactivateDevice
 *   Subscription API       -> licenseApi.renew / upgrade / applyGrace
 *   Tariff Plan API        -> licenseApi.plans
 *   Add-on API             -> licenseApi.addons
 *   Notification API       -> licenseApi.notify
 * ------------------------------------------------------------------------ */

import {
  LICENSE_ADDONS,
  LICENSE_PLANS,
  daysUntil,
  generateLicenseKey,
  type License,
  type NotificationTrigger,
} from "@/lib/license-data";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data });
const fail = <T>(error: string): ApiResult<T> => ({ ok: false, error });

/** Endpoint map — keeps future wiring in one obvious place. */
export const LICENSE_ENDPOINTS = {
  list: "/api/licenses",
  detail: (id: string) => `/api/licenses/${id}`,
  validate: "/api/licenses/validate",
  activate: "/api/licenses/activate-device",
  deactivate: "/api/licenses/deactivate-device",
  renew: "/api/subscriptions/renew",
  upgrade: "/api/subscriptions/upgrade",
  plans: "/api/tariff-plans",
  addons: "/api/addons",
  notify: "/api/notifications/license",
} as const;

export const licenseApi = {
  /** Unique-key issue. Rejects duplicates against the supplied key list. */
  generateKey(existing: string[]): ApiResult<string> {
    const key = generateLicenseKey(existing);
    if (existing.some((k) => k.toUpperCase() === key.toUpperCase())) {
      return fail("Could not issue a unique license key — please retry");
    }
    return ok(key);
  },

  isDuplicateKey(key: string, existing: string[], ignore?: string) {
    const k = key.trim().toUpperCase();
    return existing.some((e) => e.toUpperCase() === k && e !== ignore);
  },

  /** Offline stand-in for the License Validation API. */
  validate(license: License): ApiResult<{ valid: boolean; reason?: string }> {
    if (license.status === "Revoked") return ok({ valid: false, reason: "License revoked" });
    if (license.status === "Suspended") return ok({ valid: false, reason: "License suspended" });
    if (daysUntil(license.expiryDate) + (license.graceDays ?? 0) < 0) {
      return ok({ valid: false, reason: "License expired" });
    }
    return ok({ valid: true });
  },

  /** Guard used before any activation attempt. */
  canActivate(license: License): ApiResult<true> {
    if (license.status === "Revoked") return fail("Revoked licenses cannot be activated");
    if (daysUntil(license.expiryDate) + (license.graceDays ?? 0) < 0) {
      return fail("This license has expired — renew it before activation");
    }
    if (license.devicesUsed >= license.deviceLimit)
      return fail("Device limit reached for this license");
    return ok(true as const);
  },

  plans: () => LICENSE_PLANS,
  addons: () => LICENSE_ADDONS,

  /** Placeholder for the Notification API — logged until the API exists. */
  notify(trigger: NotificationTrigger): ApiResult<NotificationTrigger> {
    if (typeof console !== "undefined") {
      console.info("[license.notification.queued]", LICENSE_ENDPOINTS.notify, trigger);
    }
    return ok(trigger);
  },
};
