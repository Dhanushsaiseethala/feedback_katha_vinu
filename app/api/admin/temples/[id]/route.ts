import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk, readJson } from "@/lib/http";
import { templePatchSchema } from "@/lib/validation";
import { checkEmbeddable } from "@/lib/youtube";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const temple = await prisma.temple.findUnique({
    where: { id: (await params).id },
    include: { questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  if (!temple) return jsonError(404, "Temple not found");
  return jsonOk({ temple });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const id = (await params).id;
  const parsed = await readJson(req, templePatchSchema);
  if ("response" in parsed) return parsed.response;
  const { youtube, reviewStatus, ...rest } = parsed.data;

  const existing = await prisma.temple.findUnique({ where: { id } });
  if (!existing) return jsonError(404, "Temple not found");
  if (reviewStatus === "APPROVED" && g.admin.role !== "ADMIN") {
    return jsonError(403, "Only an administrator can approve content");
  }
  if (rest.slug && rest.slug !== existing.slug && (await prisma.temple.findUnique({ where: { slug: rest.slug } }))) {
    return jsonError(409, "Please check the highlighted fields", { slug: "This link name is already used by another temple" });
  }

  const updated = await prisma.temple.update({
    where: { id },
    data: { ...rest, ...(youtube ? { videoId: youtube } : {}), ...(reviewStatus ? { reviewStatus } : {}) },
  });

  let warning: string | null = null;
  if (youtube && youtube !== existing.videoId) {
    const check = await checkEmbeddable(youtube);
    if (!check.embeddable) warning = check.message;
  }
  if (rest.slug && rest.slug !== existing.slug) {
    warning = [warning, "The temple's link changed. Print new QR codes; old QR codes now show the temple list."].filter(Boolean).join(" ");
  }
  return jsonOk({ temple: updated, warning });
}
