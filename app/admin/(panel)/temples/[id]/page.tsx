import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { TempleForm } from "@/components/admin/TempleForm";
import { QuestionsManager } from "@/components/admin/QuestionsManager";
import { LogoPanel, ReviewPanel } from "@/components/admin/TempleSidePanels";
import { watchUrl } from "@/lib/youtube";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ warning?: string }> };

export default async function EditTemplePage({ params, searchParams }: Props) {
  const admin = await requireAdminPage();
  const { id } = await params;
  const { warning } = await searchParams;
  const temple = await prisma.temple.findUnique({
    where: { id },
    include: { questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } },
  });
  if (!temple) notFound();
  const qr = (format: string, inline = false) => `/api/admin/temples/${temple.id}/qr?format=${format}${inline ? "&inline=1" : ""}`;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-2xl font-bold text-kumkum">{temple.nameEn}</h1>
        <Link href={`/admin/temples/${temple.id}/preview`} className="btn-secondary">Preview</Link>
        <a href={`/t/${temple.slug}`} target="_blank" rel="noopener" className="btn-secondary">Open public page ↗</a>
        <a href={watchUrl(temple.videoId)} target="_blank" rel="noopener noreferrer" className="btn-secondary">Video on YouTube ↗</a>
      </div>
      {warning ? <p role="alert" className="mb-4 rounded-lg bg-turmeric-light p-3 font-semibold">⚠ {warning}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <TempleForm
            initial={{
              id: temple.id,
              slug: temple.slug,
              nameEn: temple.nameEn,
              nameTe: temple.nameTe,
              linesEn: temple.linesEn,
              linesTe: temple.linesTe,
              youtube: `https://www.youtube.com/watch?v=${temple.videoId}`,
              intervalSeconds: temple.intervalSeconds,
              status: temple.status,
              sortOrder: temple.sortOrder,
            }}
          />
          <QuestionsManager
            templeId={temple.id}
            questions={temple.questions.map((q) => ({
              id: q.id,
              type: q.type,
              required: q.required,
              textEn: q.textEn,
              textTe: q.textTe,
              optionsEn: q.optionsEn,
              optionsTe: q.optionsTe,
              exclusiveOptions: q.exclusiveOptions,
              videoTime: q.videoTime,
            }))}
          />
        </div>
        <aside className="space-y-6">
          <ReviewPanel templeId={temple.id} reviewStatus={temple.reviewStatus} status={temple.status} canApprove={admin.role === "ADMIN"} />
          <LogoPanel templeId={temple.id} slug={temple.slug} nameEn={temple.nameEn} logoUrl={temple.logoUrl} />
          <section className="space-y-3 rounded-2xl border-2 border-turmeric bg-white p-5" aria-labelledby="qr-heading">
            <h2 id="qr-heading" className="text-xl font-bold text-kumkum">QR code</h2>
            <img src={qr("svg", true)} alt={`QR code that opens /t/${temple.slug}`} width={200} height={200} className="mx-auto" />
            <p className="break-all text-center text-sm">/t/{temple.slug}</p>
            <div className="grid gap-2">
              <a className="btn-primary" href={qr("pdf")}>Download A5 print PDF</a>
              <a className="btn-secondary" href={qr("png")}>Download PNG</a>
              <a className="btn-secondary" href={qr("svg")}>Download SVG</a>
            </div>
            <p className="text-sm">The QR code uses the address in PUBLIC_BASE_URL. Test-scan a printed copy before placing it at the temple.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
