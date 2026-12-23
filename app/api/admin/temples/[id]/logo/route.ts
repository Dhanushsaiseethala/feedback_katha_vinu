import { prisma } from "@/lib/db";
import { guardAdmin, jsonError, jsonOk } from "@/lib/http";

const MAX_BYTES = 300 * 1024;

/** Detect the real image type from the file's first bytes (the browser's label is not trusted). */
function sniff(buf: Uint8Array): string | null {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (
    buf.length > 12 &&
    String.fromCharCode(...buf.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...buf.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const id = (await params).id;
  const temple = await prisma.temple.findUnique({ where: { id } });
  if (!temple) return jsonError(404, "Temple not found");

  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES + 10_000) return jsonError(413, "The logo must be smaller than 300 KB");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return jsonError(400, "Please choose an image file");
  }
  const file = form.get("logo");
  if (!(file instanceof File)) return jsonError(400, "Please choose an image file");
  if (file.size > MAX_BYTES) return jsonError(413, "The logo must be smaller than 300 KB");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime) return jsonError(415, "Only PNG, JPEG or WebP images are accepted");

  const asset = await prisma.asset.create({ data: { mime, data: Buffer.from(bytes) } });
  await prisma.temple.update({ where: { id }, data: { logoUrl: `/api/assets/${asset.id}` } });
  await deleteOldAsset(temple.logoUrl);
  return jsonOk({ logoUrl: `/api/assets/${asset.id}` });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const id = (await params).id;
  const temple = await prisma.temple.findUnique({ where: { id } });
  if (!temple) return jsonError(404, "Temple not found");
  await prisma.temple.update({ where: { id }, data: { logoUrl: null } });
  await deleteOldAsset(temple.logoUrl);
  return jsonOk({ logoUrl: null });
}

async function deleteOldAsset(url: string | null) {
  const m = url?.match(/^\/api\/assets\/([a-z0-9]+)$/i);
  if (m) await prisma.asset.deleteMany({ where: { id: m[1] } });
}
