import Link from "next/link";
import { Gopuram } from "@/components/Gopuram";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { requireAdminPage } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <div lang="en">
      <header className="border-b-4 border-turmeric bg-kumkum text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
          <Gopuram className="h-10 w-9" />
          <span className="text-lg font-bold">Temple Stories admin</span>
          <nav aria-label="Admin" className="flex flex-1 flex-wrap gap-1">
            <Link href="/admin" className="btn min-h-[44px] text-white hover:bg-white/10">
              Temples
            </Link>
            <Link href="/admin/reports" className="btn min-h-[44px] text-white hover:bg-white/10">
              Reports
            </Link>
          </nav>
          <span className="text-sm opacity-90">
            {admin.email} ({admin.role.toLowerCase()})
          </span>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
