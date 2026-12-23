import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { templeInputSchema } from "@/lib/validation";
import { checkEmbeddable } from "@/lib/youtube";

export async function GET(req: Request) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const temples = await prisma.temple.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    select: { id: true, slug: true, nameEn: true, nameTe: true, status: true, reviewStatus: true, videoId: true, _count: { select: { questions: true } } },
  });
  return jsonOk({ temples });
}

export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const parsed = await readJson(req, templeInputSchema);
  if ("response" in parsed) return parsed.response;
  const { youtube, ...rest } = parsed.data;
  if (await prisma.temple.findUnique({ where: { slug: rest.slug } })) {
    return jsonError(409, "Please check the highlighted fields", { slug: "This link name is already used by another temple" });
  }
  const temple = await prisma.temple.create({ data: { ...rest, videoId: youtube, reviewStatus: "NEEDS_REVIEW" } });
  const check = await checkEmbeddable(youtube);
  return jsonOk({ id: temple.id, warning: check.embeddable ? null : check.message }, 201);
}
