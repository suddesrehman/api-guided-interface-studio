import { format, isValid } from "date-fns";

export const idOf = (x: { id?: string; _id?: string }): string => x.id ?? x._id ?? "";

export function fmtDate(v?: string | null, pattern = "d MMM yyyy"): string {
  if (!v) return "—";
  const d = new Date(v.length === 10 ? `${v}T12:00:00` : v);
  return isValid(d) ? format(d, pattern) : "—";
}
/** Value for <input type="date"> in the visitor's own time zone. */
export function toDateInput(v?: string | null): string {
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  return isValid(d) ? format(d, "yyyy-MM-dd") : "";
}
export const today = (): string => format(new Date(), "yyyy-MM-dd");
/** A picked day sent as midday local time, so it never slips to the day before. */
export const dateToIso = (v: string): string | undefined =>
  v ? new Date(`${v}T12:00:00`).toISOString() : undefined;

export function num(v: string): number | undefined {
  if (v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}
export const str = (v: number | string | undefined | null): string => (v === undefined || v === null ? "" : String(v));

/** Drops empty values so optional fields are simply not sent. */
export function clean(o: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }
  return out;
}

/** How far a goal is, as a whole percent between 0 and 100. */
export function goalPercent(current: number | undefined, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((current ?? 0) / target) * 100)));
}

export function initials(name?: string): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}
export function label(s?: string): string {
  if (!s) return "";
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export const round = (n: number | undefined | null, digits = 0): string =>
  n === undefined || n === null ? "—" : Number(n.toFixed(digits)).toLocaleString();

export function pageHead(title: string, description: string) {
  const full = `${title} · FitTrack`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

/** validateSearch for routes whose filters are all optional text values. */
export function strSearch<K extends string>(keys: readonly K[]) {
  return (s: Record<string, unknown>): Partial<Record<K, string>> => {
    const out: Partial<Record<K, string>> = {};
    for (const k of keys) {
      const v = s[k];
      if (typeof v === "string" && v) out[k] = v;
      else if (typeof v === "number") out[k] = String(v);
    }
    return out;
  };
}
export function mergeSearch<T extends object>(prev: T, patch: Record<string, string | undefined>): T {
  const next: Record<string, unknown> = { ...prev };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === "") delete next[k];
    else next[k] = v;
  }
  return next as T;
}
