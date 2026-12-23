import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { LANG_COOKIE, toLang } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: "Temple Stories", template: "%s · Temple Stories" },
  description: "Scan the QR code at the temple to watch its story and answer short questions.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#A3161A",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <html lang={lang}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
