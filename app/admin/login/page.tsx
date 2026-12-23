"use client";

import { useState } from "react";
import { Gopuram } from "@/components/Gopuram";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        window.location.href = "/admin";
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Sign-in failed");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <div className="mb-6 flex items-center gap-3">
        <Gopuram className="h-14 w-12" />
        <h1 className="text-2xl font-bold text-kumkum">Temple Stories admin</h1>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl border-2 border-turmeric bg-white p-5" noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block font-semibold">
            Email
          </label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full rounded-lg border-2 border-ink/30 px-3" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block font-semibold">
            Password
          </label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[44px] w-full rounded-lg border-2 border-ink/30 px-3" />
        </div>
        {error ? (
          <p role="alert" className="font-semibold text-kumkum">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
