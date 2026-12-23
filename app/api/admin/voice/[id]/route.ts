import { prisma } from "@/lib/db";
import { guardAdmin } from "@/lib/http";

/** Plays a visitor's voice note. Admins only; never cached by shared caches. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guardAdmin(req);
  if ("response" in g) return g.response;
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new Response("Not found", { status: 404 });
  const note = await prisma.voiceNote.findUnique({ where: { id } });
  if (!note) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(note.data), {
    headers: {
      "Content-Type": note.mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
