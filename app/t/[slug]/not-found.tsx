import { cookies } from "next/headers";
import { SiteHeader } from "@/components/SiteHeader";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { TempleList } from "@/components/TempleList";
import { listVisibleTemples } from "@/lib/temples";
import { LANG_COOKIE, t, toLang } from "@/lib/i18n";

/** Unknown temple link: show the list of all temples. */
export default async function TempleNotFound() {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  const temples = await listVisibleTemples();
  return (
    <>
      <SiteHeader lang={lang}>
        <LanguageSwitch lang={lang} />
      </SiteHeader>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <p role="alert" className="mb-6 rounded-xl border-2 border-turmeric bg-turmeric-light p-4 text-lg font-semibold" data-testid="unknown-temple">
          {t(lang).unknownTemple}
        </p>
        <TempleList temples={temples} lang={lang} />
      </main>
    </>
  );
}
