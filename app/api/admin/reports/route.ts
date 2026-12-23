import { guardAdmin, jsonError, jsonOk } from "@/lib/http";
import { reportQuerySchema } from "@/lib/validation";
import { reportsToCsv, templeReports } from "@/lib/reports";

/** GET ?from=YYYY-MM-DD&to=YYYY-MM-DD&format=csv|json */
export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const sp = new URL(req.url).searchParams;
  const q = reportQuerySchema.safeParse({ from: sp.get("from") || undefined, to: sp.get("to") || undefined });
  if (!q.success) return jsonError(400, "Dates must look like 2026-01-31");
  const rows = await templeReports(q.data);
  if (sp.get("format") === "csv") {
    const name = `temple-feedback-summary${q.data.from ? `-from-${q.data.from}` : ""}${q.data.to ? `-to-${q.data.to}` : ""}.csv`;
    return new Response(reportsToCsv(rows), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
    });
  }
  return jsonOk({ rows });
}
