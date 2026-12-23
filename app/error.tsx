"use client";

import { startTransition, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Shown instead of the browser's "Application error" when a page cannot load,
 * usually because the database could not be reached for a moment.
 */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  // A server-side error needs fresh data from the server, not only a re-render.
  const retry = useCallback(() => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }, [router, reset]);

  useEffect(() => {
    // Try once more on its own after a few seconds.
    const t = window.setTimeout(retry, 5000);
    return () => window.clearTimeout(t);
  }, [retry]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold text-kumkum">Something went wrong</h1>
      <p className="text-lg">The page could not load. Please check your internet connection and try again.</p>
      <p className="text-lg" lang="te">పేజీ లోడ్ కాలేదు. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను చూసి మళ్ళీ ప్రయత్నించండి.</p>
      <button type="button" className="btn-primary w-full" onClick={retry}>
        Retry / మళ్ళీ ప్రయత్నించండి
      </button>
    </main>
  );
}
