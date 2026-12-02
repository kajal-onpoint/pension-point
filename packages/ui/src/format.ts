/**
 * Display formatting for money and dates. Pure string functions: amounts arrive as decimal
 * strings (never JS numbers) so no float ever touches a rupee value (CLAUDE.md §2.3).
 */

const DECIMAL = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

function parseDecimal(amount: string): { sign: string; whole: string; frac: string } {
  const match = DECIMAL.exec(amount);
  if (!match) throw new Error("Expected a decimal string such as '1234567.5'");
  const [, sign = "", whole = "0", frac = ""] = match;
  return { sign, whole: whole.replace(/^0+(?=\d)/, ""), frac };
}

/** Indian digit grouping: 12,34,56,789. */
function groupIndian(whole: string): string {
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return rest ? `${rest},${last3}` : last3;
}

export interface FormatInrOptions {
  /** Show paise (default true). When false the amount must already be whole rupees. */
  paise?: boolean;
  /** Prefix with ₹ (default true). */
  symbol?: boolean;
}

/** Format a rupee amount given as a decimal string, with Indian grouping (₹12,34,567.00). */
export function formatInr(amount: string, options: FormatInrOptions = {}): string {
  const { paise = true, symbol = true } = options;
  const { sign, whole, frac } = parseDecimal(amount);
  if (!paise && frac.replace(/0/g, "") !== "") {
    throw new Error("formatInr with paise:false needs a whole-rupee amount; round in the engine");
  }
  const tail = paise ? `.${frac.padEnd(2, "0")}` : "";
  return `${sign}${symbol ? "₹" : ""}${groupIndian(whole)}${tail}`;
}

/** DD/MM/YYYY from an ISO date (YYYY-MM-DD), without time-zone conversion. */
export function formatDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) throw new Error("formatDate expects YYYY-MM-DD");
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/** Like formatDate but returns the original string when it is not an ISO date prefix. */
export function tryFormatDate(value: string): string {
  const s = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return value;
  try {
    return formatDate(s);
  } catch {
    return value;
  }
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function below100(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  const t = TENS[Math.floor(n / 10)] ?? "";
  const o = ONES[n % 10] ?? "";
  return o ? `${t}-${o}` : t;
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}

/** Whole-number words in the Indian system (lakh, crore). Input is a digit string. */
function integerWords(digits: string): string {
  if (/^0*$/.test(digits)) return "Zero";
  // Crores can exceed 99, so recurse on the crore part.
  const crore = digits.length > 7 ? digits.slice(0, -7) : "";
  const rest = digits.slice(-7).padStart(7, "0");
  const lakh = Number(rest.slice(0, 2));
  const thousand = Number(rest.slice(2, 4));
  const hundreds = Number(rest.slice(4));
  const parts: string[] = [];
  if (crore && !/^0*$/.test(crore)) parts.push(`${integerWords(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (hundreds) parts.push(below1000(hundreds));
  return parts.join(" ");
}

/**
 * Amount in words, Indian numbering, as printed on orders and bills:
 * "Rupees Ten Lakh Eighty-Eight Thousand Seven Hundred Sixty Only".
 * English only for now; Marathi words are tracked in docs/14 (Q-26).
 */
export function amountInWords(amount: string): string {
  const { sign, whole, frac } = parseDecimal(amount);
  const paise = Number(frac.padEnd(2, "0"));
  const rupees = `Rupees ${integerWords(whole)}`;
  const tail = paise ? ` and ${below100(paise)} Paise` : "";
  return `${sign ? "Minus " : ""}${rupees}${tail} Only`;
}

/** Compare two decimal strings without converting to floats (for sorting money columns). */
export function compareDecimal(a: string, b: string): number {
  const pa = parseDecimal(a);
  const pb = parseDecimal(b);
  const negA = pa.sign === "-" && /[1-9]/.test(pa.whole + pa.frac);
  const negB = pb.sign === "-" && /[1-9]/.test(pb.whole + pb.frac);
  if (negA !== negB) return negA ? -1 : 1;
  const mag = (p: typeof pa) => [p.whole, p.frac.padEnd(2, "0")] as const;
  const [wa, fa] = mag(pa);
  const [wb, fb] = mag(pb);
  let cmp =
    wa.length - wb.length || (wa < wb ? -1 : wa > wb ? 1 : 0) || (fa < fb ? -1 : fa > fb ? 1 : 0);
  cmp = Math.sign(cmp);
  return negA ? -cmp : cmp;
}
