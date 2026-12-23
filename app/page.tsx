import { cookies } from "next/headers";
import { SiteHeader } from "@/components/SiteHeader";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { TempleList } from "@/components/TempleList";
import { listVisibleTemples } from "@/lib/temples";
import { LANG_COOKIE, t, toLang } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  const temples = await listVisibleTemples();
  return (
    <>
      <SiteHeader lang={lang}>
        <LanguageSwitch lang={lang} />
      </SiteHeader>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <p className="mb-6 text-lg">{t(lang).tagline}</p>
        <TempleList temples={temples} lang={lang} />
      </main>
    </>
  );
}
