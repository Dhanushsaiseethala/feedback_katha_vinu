import { prisma } from "@/lib/db";
import { guardAdmin, jsonError } from "@/lib/http";
import { publicBaseUrl, qrPdfA5, qrPng, qrSvg, templeUrl } from "@/lib/qr";

/** GET ?format=png|svg|pdf  — downloads the temple's QR code. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const temple = await prisma.temple.findUnique({ where: { id: (await params).id }, select: { slug: true, nameEn: true } });
  if (!temple) return jsonError(404, "Temple not found");

  const format = new URL(req.url).searchParams.get("format") || "png";
  const url = templeUrl(publicBaseUrl(req), temple.slug);
  const file = `temple-stories-${temple.slug}`;
  const download = new URL(req.url).searchParams.get("inline") !== "1";
  const disposition = (name: string) => `${download ? "attachment" : "inline"}; filename="${name}"`;

  if (format === "svg") {
    return new Response(await qrSvg(url), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Content-Disposition": disposition(`${file}.svg`), "Cache-Control": "no-store" },
    });
  }
  if (format === "pdf") {
    const pdf = await qrPdfA5({ url, nameEn: temple.nameEn });
    return new Response(Buffer.from(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": disposition(`${file}-A5.pdf`), "Cache-Control": "no-store" },
    });
  }
  if (format === "png") {
    return new Response(new Uint8Array(await qrPng(url)), {
      headers: { "Content-Type": "image/png", "Content-Disposition": disposition(`${file}.png`), "Cache-Control": "no-store" },
    });
  }
  return jsonError(400, "format must be png, svg or pdf");
}
