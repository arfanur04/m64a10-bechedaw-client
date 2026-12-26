import { toast } from "@heroui/react";
import { authClient } from "@/lib/auth-client";
import type { PaginationMeta } from "@/features/shared/types";
import { safeInternalPath } from "@/features/auth/return-path";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

let cachedToken: { token: string; fetchedAt: number } | null = null;
const TOKEN_TTL_MS = 10 * 60 * 1000;
// The session cookie is HttpOnly, so login state can't be detected via
// document.cookie. Instead, failed token lookups (guests) are negatively
// cached briefly so public pages don't hit the token endpoint repeatedly,
// and concurrent callers share a single in-flight token request.
const GUEST_TOKEN_TTL_MS = 30 * 1000;
let guestUntil = 0;
let tokenInFlight: Promise<string | null> | null = null;

async function fetchTokenFromEndpoint(): Promise<string | null> {
  try {
    // Guests have no session: probing get-session first returns a clean
    // 200/null instead of a 401 from the token endpoint, so public pages
    // don't spam the console. The token endpoint is only called when a
    // session actually exists.
    const { data: sessionData } = await authClient.getSession();
    if (!sessionData?.session) return null;
    const { data, error } = await authClient.token();
    if (error || !data?.token) return null;
    return data.token;
  } catch {
    return null;
  }
}

async function getToken(force = false): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (!force && cachedToken && Date.now() - cachedToken.fetchedAt < TOKEN_TTL_MS) {
    return cachedToken.token;
  }
  if (!force && Date.now() < guestUntil) return null;
  if (tokenInFlight) return tokenInFlight;
  tokenInFlight = (async () => {
    const token = await fetchTokenFromEndpoint();
    if (token) {
      cachedToken = { token, fetchedAt: Date.now() };
      guestUntil = 0;
    } else {
      cachedToken = null;
      guestUntil = Date.now() + GUEST_TOKEN_TTL_MS;
    }
    return token;
  })();
  try {
    return await tokenInFlight;
  } finally {
    tokenInFlight = null;
  }
}

export function clearTokenCache() {
  cachedToken = null;
  guestUntil = 0;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  formData?: FormData;
  query?: Record<string, string | number | undefined | null>;
  /** Attach the Better Auth JWT (default true). Public endpoints tolerate a missing token. */
  auth?: boolean;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function parseError(res: Response): Promise<string> {
  try {
    const json = (await res.json()) as { message?: string; errors?: Array<{ message?: string }> };
    if (json.errors?.length && json.errors[0].message) return json.errors[0].message;
    return json.message ?? `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

async function handleUnauthorized() {
  clearTokenCache();
  try {
    await authClient.signOut();
  } catch {
    // already signed out
  }
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    // Carry the current page so login can return the user here afterwards.
    const target = safeInternalPath(`${window.location.pathname}${window.location.search}`);
    const loginUrl = target && target !== "/" ? `/login?callbackUrl=${encodeURIComponent(target)}` : "/login";
    // Outside React (non-component fetcher) — a hard navigation is intentional here.
    window.location.href = loginUrl;
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { envelope } = await requestEnvelope<T>(path, options);
  return envelope.data;
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestOptions = {},
): Promise<{ data: T[]; meta: PaginationMeta }> {
  const { envelope } = await requestEnvelope<T[]>(path, options);
  return {
    data: envelope.data,
    meta: envelope.meta ?? { page: 1, limit: 12, total: envelope.data.length, totalPages: 1 },
  };
}

async function requestEnvelope<T>(
  path: string,
  options: RequestOptions,
): Promise<{ envelope: Envelope<T> }> {
  const { method = "GET", body, formData, query, auth = true } = options;
  const doFetch = async (token: string | null) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let payload: BodyInit | undefined;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    return fetch(buildUrl(path, query), { method, headers, body: payload });
  };

  let token = auth ? await getToken() : null;
  let res = await doFetch(token);

  // 401: token may be stale/expired — refresh once, then sign out.
  if (res.status === 401 && auth) {
    token = await getToken(true);
    if (token) res = await doFetch(token);
    if (res.status === 401) {
      await handleUnauthorized();
      throw new ApiError(401, "Your session has expired. Please log in again.");
    }
  }

  if (!res.ok) {
    const message = await parseError(res);
    if (res.status === 403) toast.danger("Not allowed", { description: message });
    throw new ApiError(res.status, message);
  }

  const envelope = (await res.json()) as Envelope<T>;
  return { envelope };
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"], auth = true) =>
    apiRequest<T>(path, { query, auth }),
  getPage: <T>(path: string, query?: RequestOptions["query"]) =>
    apiRequestWithMeta<T>(path, { query }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: "POST", body, auth }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: "PATCH", body }),
  del: <T>(path: string) => apiRequest<T>(path, { method: "DELETE" }),
  postForm: <T>(path: string, formData: FormData) =>
    apiRequest<T>(path, { method: "POST", formData }),
  patchForm: <T>(path: string, formData: FormData) =>
    apiRequest<T>(path, { method: "PATCH", formData }),
};
