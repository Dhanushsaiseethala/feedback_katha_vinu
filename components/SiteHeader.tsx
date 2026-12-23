import Link from "next/link";
import { Gopuram } from "./Gopuram";
import { t, type Lang } from "@/lib/i18n";

export function SiteHeader({ lang, children }: { lang: Lang; children?: React.ReactNode }) {
  const d = t(lang);
  return (
    <header className="border-b-4 border-turmeric bg-kumkum text-white">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
        <Gopuram className="h-12 w-10 shrink-0" />
        <Link href="/" className="min-h-[44px] flex-1 py-2 text-xl font-bold leading-tight">
          {d.appName}
        </Link>
        {children}
      </div>
    </header>
  );
}
