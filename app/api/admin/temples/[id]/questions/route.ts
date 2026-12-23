import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { questionInputSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const templeId = (await params).id;
  if (!(await prisma.temple.findUnique({ where: { id: templeId }, select: { id: true } }))) return jsonError(404, "Temple not found");
  const parsed = await readJson(req, questionInputSchema);
  if ("response" in parsed) return parsed.response;
  const last = await prisma.question.aggregate({ where: { templeId }, _max: { sortOrder: true } });
  const question = await prisma.question.create({
    data: { ...parsed.data, templeId, sortOrder: (last._max.sortOrder ?? -1) + 1 },
  });
  return jsonOk({ question }, 201);
}
