import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TemplePage } from "@/components/visitor/TemplePage";
import { getVisibleTemple } from "@/lib/temples";
import { LANG_COOKIE, toLang } from "@/lib/i18n";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ lang?: string }> };

async function load(slugRaw: string) {
  const parsed = slugSchema.safeParse(decodeURIComponent(slugRaw));
  if (!parsed.success) return null;
  return getVisibleTemple(parsed.data);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const temple = await load((await params).slug);
  if (!temple) return { title: "Temple not found" };
  return { title: temple.nameEn, description: temple.linesEn[0] };
}

export default async function TempleRoute({ params, searchParams }: Params) {
  const temple = await load((await params).slug);
  if (!temple) notFound();
  const sp = await searchParams;
  const lang = sp.lang === "te" || sp.lang === "en" ? sp.lang : toLang((await cookies()).get(LANG_COOKIE)?.value);
  return <TemplePage temple={temple} initialLang={lang} />;
}
