"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

/** EN / తెలుగు switch. Saves the choice in a cookie (1 year) so it is remembered. */
export function LanguageSwitch({ lang, onChange }: { lang: Lang; onChange?: (lang: Lang) => void }) {
  const router = useRouter();

  function choose(next: Lang) {
    if (next === lang) return;
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    if (onChange) onChange(next);
    else router.refresh();
  }

  return (
    <div role="group" aria-label="Language / భాష" className="flex overflow-hidden rounded-xl border-2 border-turmeric">
      <button
        type="button"
        onClick={() => choose("en")}
        aria-pressed={lang === "en"}
        className={`min-h-[44px] min-w-[44px] px-3 text-base font-semibold ${lang === "en" ? "bg-turmeric text-ink" : "bg-transparent text-white"}`}
      >
        English
      </button>
      <button
        type="button"
        lang="te"
        onClick={() => choose("te")}
        aria-pressed={lang === "te"}
        className={`min-h-[44px] min-w-[44px] px-3 text-base font-semibold ${lang === "te" ? "bg-turmeric text-ink" : "bg-transparent text-white"}`}
      >
        తెలుగు
      </button>
    </div>
  );
}
