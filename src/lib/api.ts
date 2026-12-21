// Single entry point for the external Express API. Every screen goes through `api()`.
const ENV_BASE = (import.meta.env["VITE_API_BASE_URL"] as string | undefined) || "";
export const DEFAULT_BASE_URL = ENV_BASE || "http://localhost:5000";
const TOKEN_KEY = "ft_token";
const BASE_KEY = "ft_api_base";
export const UNAUTHORIZED_EVENT = "ft:unauthorized";

const hasWindow = () => typeof window !== "undefined";

export function getBaseUrl(): string {
  const stored = hasWindow() ? window.localStorage.getItem(BASE_KEY) : null;
  return (stored || DEFAULT_BASE_URL).replace(/\/+$/, "");
}
export function setBaseUrl(url: string) {
  const v = url.trim();
  if (v) window.localStorage.setItem(BASE_KEY, v);
  else window.localStorage.removeItem(BASE_KEY);
}
export function getToken(): string | null {
  return hasWindow() ? window.localStorage.getItem(TOKEN_KEY) : null;
}
export function setToken(token: string | null) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export type Query = Record<string, string | number | boolean | undefined | null>;

/** Builds an absolute API URL and leaves out empty query values. */
export function buildUrl(path: string, query?: Query, base = getBaseUrl()): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v === undefined || v === null || v === "") continue;
    params.set(k, String(v));
  }
  const qs = params.toString();
  return `${base}${path}${qs ? `?${qs}` : ""}`;
}

/** Uploaded pictures are stored as server paths; external URLs pass through. */
export function assetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  return /^(https?:|data:|blob:)/.test(path) ? path : `${getBaseUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

export interface FieldError {
  field: string;
  message: string;
}
export class ApiError extends Error {
  status: number;
  details: FieldError[];
  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** One readable line for toasts and error blocks. */
export function errMsg(e: unknown): string {
  if (e instanceof ApiError) {
    const d = e.details.map((x) => x.message).filter(Boolean);
    return d.length ? `${e.message} ${d.join(" ")}` : e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
}

async function request(path: string, opts: Options): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const init: RequestInit = { method: opts.method ?? "GET", headers };
  if (opts.body instanceof FormData) init.body = opts.body;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), init);
  } catch {
    throw new ApiError(
      0,
      `Can't reach the server at ${getBaseUrl()}. Check that your API is running and allows requests from this site.`,
    );
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    let details: FieldError[] = [];
    try {
      const data = (await res.json()) as { message?: string; details?: FieldError[] };
      if (data.message) message = data.message;
      if (Array.isArray(data.details)) details = data.details;
    } catch {
      // non-JSON error body
    }
    if (res.status === 401 && token && hasWindow()) {
      setToken(null);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(res.status, message, details);
  }
  return res;
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const res = await request(path, opts);
  return (await res.json()) as T;
}

/** Fetches a protected file (CSV/PDF report) and saves it on the visitor's device. */
export async function download(path: string, query: Query, filename: string) {
  const res = await request(path, { query });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
