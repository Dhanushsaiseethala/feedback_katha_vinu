import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { fieldErrors } from "./validation";
import { getAdmin, type AdminUser } from "./auth";

export function jsonError(status: number, error: string, fields?: Record<string, string>) {
  return NextResponse.json({ error, ...(fields ? { fields } : {}) }, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/** Parse and validate a JSON body. Returns either the data or a ready-made 400 response. */
export async function readJson<S extends ZodTypeAny>(
  req: Request,
  schema: S,
  maxBytes = 64_000,
): Promise<{ data: z.output<S> } | { response: NextResponse }> {
  const len = Number(req.headers.get("content-length") || "0");
  if (len > maxBytes) return { response: jsonError(413, "Request too large") };
  let body: unknown;
  try {
    const textBody = await req.text();
    if (textBody.length > maxBytes) return { response: jsonError(413, "Request too large") };
    body = JSON.parse(textBody);
  } catch {
    return { response: jsonError(400, "Invalid JSON") };
  }
  try {
    return { data: schema.parse(body) };
  } catch (e) {
    if (e instanceof ZodError) return { response: jsonError(400, "Please check the highlighted fields", fieldErrors(e)) };
    throw e;
  }
}

/**
 * Same-origin check for state-changing requests (defence against CSRF in addition
 * to the SameSite=Strict cookie).
 */
export function isSameOrigin(req: NextRequest | Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.method === "GET" || req.method === "HEAD";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Every admin API handler starts with this. Returns the admin or an error response. */
export async function guardAdmin(
  req: Request,
  opts: { role?: "ADMIN" } = {},
): Promise<{ admin: AdminUser } | { response: NextResponse }> {
  if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
    return { response: jsonError(403, "Cross-site request blocked") };
  }
  const admin = await getAdmin();
  if (!admin) return { response: jsonError(401, "Please sign in") };
  if (opts.role === "ADMIN" && admin.role !== "ADMIN") return { response: jsonError(403, "Only an administrator can do this") };
  return { admin };
}

// ---- simple in-memory rate limiting (per server instance) --------------------

const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

/** Used only as a rate-limit key in memory; never stored. */
export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : req.headers.get("x-real-ip")) || "unknown";
}
