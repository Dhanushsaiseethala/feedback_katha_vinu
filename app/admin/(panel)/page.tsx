import Link from "next/link";
import { prisma } from "@/lib/db";
import { TempleIcon } from "@/components/TempleIcon";

export default async function AdminHome() {
  const temples = await prisma.temple.findMany({
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    include: { _count: { select: { questions: true } } },
  });
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-2xl font-bold text-kumkum">Temples</h1>
        <Link href="/admin/temples/new" className="btn-primary">
          + Add temple
        </Link>
      </div>
      <div className="overflow-x-auto rounded-2xl border-2 border-turmeric bg-white">
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-turmeric-light">
            <tr>
              <th scope="col" className="p-3">Temple</th>
              <th scope="col" className="p-3">Link</th>
              <th scope="col" className="p-3">Questions</th>
              <th scope="col" className="p-3">Visibility</th>
              <th scope="col" className="p-3">Review</th>
              <th scope="col" className="p-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {temples.map((t) => (
              <tr key={t.id} className="border-t border-turmeric/50">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <TempleIcon slug={t.slug} logoUrl={t.logoUrl} name={t.nameEn} size={40} />
                    <div>
                      <Link href={`/admin/temples/${t.id}`} className="font-semibold text-kumkum underline">
                        {t.nameEn}
                      </Link>
                      <div lang="te" className="text-sm text-ink/80">{t.nameTe}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 font-mono text-sm">/t/{t.slug}</td>
                <td className="p-3">{t._count.questions}</td>
                <td className="p-3">{t.status === "VISIBLE" ? "Visible" : <strong className="text-kumkum">Hidden</strong>}</td>
                <td className="p-3">
                  {t.reviewStatus === "APPROVED" ? (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-sm font-semibold text-green-900">Approved</span>
                  ) : (
                    <span className="rounded-full bg-turmeric-light px-2 py-1 text-sm font-semibold text-kumkum">Needs review</span>
                  )}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Link href={`/admin/temples/${t.id}`} className="btn-secondary">Edit</Link>
                    <Link href={`/admin/temples/${t.id}/preview`} className="btn-secondary">Preview</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
