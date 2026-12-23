import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { questionInputSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const id = (await params).id;
  if (!(await prisma.question.findUnique({ where: { id }, select: { id: true } }))) return jsonError(404, "Question not found");
  const parsed = await readJson(req, questionInputSchema);
  if ("response" in parsed) return parsed.response;
  const question = await prisma.question.update({ where: { id }, data: parsed.data });
  return jsonOk({ question });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const id = (await params).id;
  const res = await prisma.question.deleteMany({ where: { id } });
  if (res.count === 0) return jsonError(404, "Question not found");
  return jsonOk({ ok: true });
}
