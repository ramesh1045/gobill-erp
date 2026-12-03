/**
 * Referral-scoped persisted collections. Reuses the existing `useCollection`
 * localStorage store and the existing referral demo datasets as seeds.
 * Keys are prefixed with the referral code so data stays isolated per partner.
 */
import { useCollection } from "@/lib/admin-store";
import { referralBank, referralProfile } from "@/lib/referral-dashboard-data";
import {
  referralAddonRequests,
  referralFeatureRequests,
  type ReferralAddonRequest,
  type ReferralFeatureRequest,
} from "@/lib/referral-portal-data";

const P = `referral.${referralProfile.code}`;

export type ReferralProfileRecord = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  address: string;
  profession: string;
  organisation: string;
  experience: string;
  territory: string;
};

export type ReferralBankRecord = typeof referralBank & { id: string };

const profileSeed: ReferralProfileRecord[] = [
  {
    id: "me",
    name: referralProfile.name,
    email: referralProfile.email,
    mobile: referralProfile.mobile,
    address: referralProfile.address,
    profession: "Independent Business Consultant",
    organisation: "Desai Advisory Services",
    experience: "8 years",
    territory: "Mumbai & Thane",
  },
];
const bankSeed: ReferralBankRecord[] = [{ id: "me", ...referralBank }];

export const useReferralFeatureRequests = () =>
  useCollection<ReferralFeatureRequest>(`${P}.featureRequests`, referralFeatureRequests);
export const useReferralAddonRequests = () =>
  useCollection<ReferralAddonRequest>(`${P}.addonRequests`, referralAddonRequests);
export const useReferralProfileRecord = () =>
  useCollection<ReferralProfileRecord>(`${P}.profile`, profileSeed);
export const useReferralBankRecord = () => useCollection<ReferralBankRecord>(`${P}.bank`, bankSeed);

export function nextReferralId(prefix: string, rows: { id: string }[]): string {
  const max = rows.reduce((m, r) => {
    const n = Number(String(r.id).replace(/\D/g, ""));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `${prefix}-${max + 1}`;
}
