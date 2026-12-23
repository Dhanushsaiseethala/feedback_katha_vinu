"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, isApiError } from "./api";
import { TempleIcon } from "@/components/TempleIcon";

export function ReviewPanel({
  templeId,
  reviewStatus,
  status,
  canApprove,
}: {
  templeId: string;
  reviewStatus: "NEEDS_REVIEW" | "APPROVED";
  status: "VISIBLE" | "HIDDEN";
  canApprove: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  async function patch(body: Record<string, string>) {
    try {
      await api(`/api/admin/temples/${templeId}`, { method: "PATCH", body });
      setMsg("Saved.");
      router.refresh();
    } catch (e) {
      setMsg(isApiError(e) ? e.error : "Could not save");
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border-2 border-turmeric bg-white p-5" aria-labelledby="review-heading">
      <h2 id="review-heading" className="text-xl font-bold text-kumkum">Status</h2>
      <p>
        Content:{" "}
        {reviewStatus === "APPROVED" ? (
          <strong className="text-green-900">Approved</strong>
        ) : (
          <strong className="text-kumkum">Needs review</strong>
        )}
      </p>
      {reviewStatus === "NEEDS_REVIEW" ? (
        canApprove ? (
          <button type="button" className="btn-primary w-full" onClick={() => patch({ reviewStatus: "APPROVED" })}>
            Approve content
          </button>
        ) : (
          <p className="text-sm">Only an administrator can approve content.</p>
        )
      ) : (
        <button type="button" className="btn-secondary w-full" onClick={() => patch({ reviewStatus: "NEEDS_REVIEW" })}>
          Mark as “Needs review”
        </button>
      )}
      <p>
        Visitors: <strong>{status === "VISIBLE" ? "can see this temple" : "cannot see this temple (hidden)"}</strong>
      </p>
      <button type="button" className="btn-secondary w-full" onClick={() => patch({ status: status === "VISIBLE" ? "HIDDEN" : "VISIBLE" })}>
        {status === "VISIBLE" ? "Hide temple" : "Show temple"}
      </button>
      <p aria-live="polite" className="min-h-[1.5rem] font-semibold">{msg}</p>
    </section>
  );
}

export function LogoPanel({ templeId, slug, nameEn, logoUrl }: { templeId: string; slug: string; nameEn: string; logoUrl: string | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    setMsg(null);
    const form = new FormData();
    form.append("logo", file);
    try {
      const res = await fetch(`/api/admin/temples/${templeId}/logo`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      setMsg(res.ok ? "Logo uploaded." : data.error || "Upload failed");
      if (res.ok) router.refresh();
    } catch {
      setMsg("Network error");
    } finally {
      setBusy(false);
    }
  }

  async function removeLogo() {
    try {
      await api(`/api/admin/temples/${templeId}/logo`, { method: "DELETE" });
      setMsg("Logo removed. The placeholder icon is shown.");
      router.refresh();
    } catch (e) {
      setMsg(isApiError(e) ? e.error : "Could not remove");
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border-2 border-turmeric bg-white p-5" aria-labelledby="logo-heading">
      <h2 id="logo-heading" className="text-xl font-bold text-kumkum">Logo</h2>
      <TempleIcon slug={slug} logoUrl={logoUrl} name={nameEn} size={96} />
      <p className="text-sm">Upload the official logo only after the temple has given permission. PNG, JPEG or WebP, up to 300 KB. Until then the original placeholder icon is shown.</p>
      <label className="btn-secondary w-full cursor-pointer focus-within:ring-4 focus-within:ring-kumkum">
        {busy ? "Uploading…" : "Upload logo"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </label>
      {logoUrl ? (
        <button type="button" className="btn-secondary w-full" onClick={removeLogo}>
          Remove logo
        </button>
      ) : null}
      <p aria-live="polite" className="min-h-[1.5rem] font-semibold">{msg}</p>
    </section>
  );
}
