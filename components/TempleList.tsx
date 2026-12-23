import Link from "next/link";
import { TempleIcon } from "./TempleIcon";
import type { TempleListItem } from "@/lib/temples";
import { t, type Lang } from "@/lib/i18n";

export function TempleList({ temples, lang }: { temples: TempleListItem[]; lang: Lang }) {
  const d = t(lang);
  return (
    <section aria-labelledby="all-temples">
      <h2 id="all-temples" className="mb-3 text-xl font-bold text-kumkum">
        {d.allTemples}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {temples.map((temple) => (
          <li key={temple.slug}>
            <Link
              href={`/t/${temple.slug}`}
              className="flex min-h-[44px] items-center gap-3 rounded-2xl border-2 border-turmeric bg-white p-3 hover:bg-turmeric-light"
            >
              <TempleIcon slug={temple.slug} logoUrl={temple.logoUrl} name={temple.nameEn} size={56} />
              <span className="flex flex-col">
                <span className="font-semibold">{temple.nameEn}</span>
                <span lang="te" className="text-ink/80">
                  {temple.nameTe}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
