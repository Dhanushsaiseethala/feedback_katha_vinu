import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { reorderSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** Body: { ids: [questionId, ...] } in the new order. */
export async function PUT(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const templeId = (await params).id;
  const parsed = await readJson(req, reorderSchema);
  if ("response" in parsed) return parsed.response;
  const ids = parsed.data.ids;
  const existing = await prisma.question.findMany({ where: { templeId }, select: { id: true } });
  const known = new Set(existing.map((q) => q.id));
  if (ids.length !== known.size || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) {
    return jsonError(400, "The list must contain every question of this temple exactly once");
  }
  await prisma.$transaction(ids.map((id, i) => prisma.question.update({ where: { id }, data: { sortOrder: i } })));
  return jsonOk({ ok: true });
}
