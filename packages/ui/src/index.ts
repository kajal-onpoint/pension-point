/** Shared UI helpers and components (Money, DateText, status chips). Components arrive in story 0.6. */

/** Format a rupee amount given as a decimal string, with Indian grouping (12,34,567.00). */
export function formatInr(amount: string): string {
  const match = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  if (!match) throw new Error("formatInr expects a decimal string such as '1234567.5'");
  const [, sign = "", whole = "0", frac = ""] = match;
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  const grouped = rest ? `${rest},${last3}` : last3;
  return `${sign}₹${grouped}.${frac.padEnd(2, "0")}`;
}

/** DD/MM/YYYY from an ISO date (YYYY-MM-DD), without time-zone conversion. */
export function formatDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) throw new Error("formatDate expects YYYY-MM-DD");
  return `${m[3]}/${m[2]}/${m[1]}`;
}
