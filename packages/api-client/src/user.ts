import { laperApi } from "./client";

export type CreditBalance = {
  balance: number;
  daily_credits?: number;
  daily_refresh?: number;
  monthly_credits?: number;
  /** Credits consumed this calendar month (Asia/Shanghai). */
  monthly_used?: number;
  monthly_bonus?: number;
  issued?: {
    daily?: boolean;
    monthly?: boolean;
    daily_amount?: number;
    monthly_amount?: number;
  };
};

export type CreditLedgerItem = {
  id: string;
  amount: number;
  reason?: string;
  created_at?: string;
};

export type ReferralInfo = {
  referral_code?: string;
  referral_url?: string;
  invite_code?: string;
};

export async function getCreditBalance() {
  return laperApi.post<CreditBalance>("user/credits/balance", {});
}

export async function listCreditLedger(params: { page?: number; page_size?: number } = {}) {
  return laperApi.post<{ items: CreditLedgerItem[]; total: number }>(
    "user/credits/list",
    {
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
    },
  );
}

export async function getReferralInfo() {
  return laperApi.post<ReferralInfo>("user/referral/info", {});
}

export async function redeemInviteCode(code: string) {
  return laperApi.post<unknown>("user/referral/redeem", { code });
}

export type ReferralListItem = {
  id: string;
  display_name?: string | null;
  email_masked?: string | null;
  created_at?: string | null;
  credits_earned?: number | null;
};

export async function listReferrals(params: { page?: number; page_size?: number } = {}) {
  return laperApi.post<{ items: ReferralListItem[]; total: number }>(
    "user/referral/list",
    {
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
    },
  );
}
