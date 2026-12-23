import { guardAdmin, jsonError } from "@/lib/http";
import { reportQuerySchema } from "@/lib/validation";
import { responsesToCsv, templeResponses } from "@/lib/reports";
import { prisma } from "@/lib/db";

/** GET ?from&to — every feedback response for one temple as CSV (one row per visit). */
export async function GET(req: Request, { params }: { params: Promise<{ templeId: string }> }) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const { templeId } = await params;
  const sp = new URL(req.url).searchParams;
  const q = reportQuerySchema.safeParse({ from: sp.get("from") || undefined, to: sp.get("to") || undefined });
  if (!q.success) return jsonError(400, "Dates must look like 2026-01-31");
  const temple = await prisma.temple.findUnique({ where: { id: templeId }, select: { slug: true } });
  if (!temple) return jsonError(404, "Temple not found");
  const { questions, sessions } = await templeResponses(templeId, q.data);
  const name = `feedback-${temple.slug}${q.data.from ? `-from-${q.data.from}` : ""}${q.data.to ? `-to-${q.data.to}` : ""}.csv`;
  return new Response(responsesToCsv(questions, sessions), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
