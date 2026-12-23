"use client";

export interface ApiError {
  error: string;
  fields?: Record<string, string>;
  status: number;
}

/** fetch() wrapper for the admin API: JSON in, JSON out, errors as ApiError. */
export async function api<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw { error: "Network error. Please check the connection and try again.", status: 0 } satisfies ApiError;
  }
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw { error: "Please sign in", status: 401 } satisfies ApiError;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { error: data.error || `Request failed (${res.status})`, fields: data.fields, status: res.status } satisfies ApiError;
  return data as T;
}

export function isApiError(e: unknown): e is ApiError {
  return typeof e === "object" && e !== null && "error" in e;
}
