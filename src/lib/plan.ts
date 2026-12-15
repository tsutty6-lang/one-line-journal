export const FREE_MONTHLY_LIMIT = 5;
export const PRO_MONTHLY_LIMIT = 100;

export function isProStatus(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing";
}

export function monthlyLimit(status: string | null | undefined): number {
  return isProStatus(status) ? PRO_MONTHLY_LIMIT : FREE_MONTHLY_LIMIT;
}

export function canUseAi(used: number, status: string | null | undefined): boolean {
  return used < monthlyLimit(status);
}

export function startOfMonthUtc(now: Date): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}
