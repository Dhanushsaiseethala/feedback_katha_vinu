import "server-only";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

const KUMKUM = rgb(0xa3 / 255, 0x16 / 255, 0x1a / 255);
const TURMERIC = rgb(0xf2 / 255, 0xb7 / 255, 0x05 / 255);
const INK = rgb(0x2a / 255, 0x1a / 255, 0x14 / 255);

const QR_OPTS = { errorCorrectionLevel: "M" as const, margin: 2, color: { dark: "#000000", light: "#FFFFFF" } };

/** The address inside every QR code. */
export function templeUrl(baseUrl: string, slug: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/t/${encodeURIComponent(slug)}`;
}

export function publicBaseUrl(req: Request): string {
  const env = process.env.PUBLIC_BASE_URL?.trim();
  if (env) return env.replace(/\/+$/, "");
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || url.host;
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export async function qrPng(url: string, width = 1024): Promise<Buffer> {
  return QRCode.toBuffer(url, { ...QR_OPTS, type: "png", width });
}

export async function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { ...QR_OPTS, type: "svg" });
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) line = next;
    else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Only characters the standard PDF font can draw (Telugu needs shaping that pdf-lib cannot do). */
function latin(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
}

/** A5 portrait (148 x 210 mm) poster: temple name, large QR code and "Scan to see the temple's story". */
export async function qrPdfA5(opts: { url: string; nameEn: string }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${latin(opts.nameEn)} - QR code`);
  pdf.setCreator("Temple Stories");
  const W = 419.53;
  const H = 595.28;
  const page = pdf.addPage([W, H]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);

  // Border: kumkum frame with a turmeric inner line.
  page.drawRectangle({ x: 14, y: 14, width: W - 28, height: H - 28, borderColor: KUMKUM, borderWidth: 6 });
  page.drawRectangle({ x: 24, y: 24, width: W - 48, height: H - 48, borderColor: TURMERIC, borderWidth: 2 });

  // Header band.
  page.drawRectangle({ x: 24, y: H - 96, width: W - 48, height: 72, color: KUMKUM });
  page.drawText("Temple Stories", { x: 40, y: H - 70, size: 22, font: bold, color: rgb(1, 1, 1) });

  // Temple name (wrapped, centred).
  const nameSize = 20;
  const nameLines = wrap(latin(opts.nameEn), bold, nameSize, W - 90).slice(0, 3);
  let y = H - 130;
  for (const line of nameLines) {
    const w = bold.widthOfTextAtSize(line, nameSize);
    page.drawText(line, { x: (W - w) / 2, y, size: nameSize, font: bold, color: INK });
    y -= nameSize + 6;
  }

  // QR code.
  const png = await pdf.embedPng(await qrPng(opts.url, 1200));
  const qrSize = 270;
  const qrY = y - qrSize - 10;
  page.drawImage(png, { x: (W - qrSize) / 2, y: qrY, width: qrSize, height: qrSize });

  // Call to action.
  const cta = "Scan to see the temple's story";
  const ctaSize = 19;
  const ctaW = bold.widthOfTextAtSize(cta, ctaSize);
  page.drawText(cta, { x: (W - ctaW) / 2, y: qrY - 34, size: ctaSize, font: bold, color: KUMKUM });

  // Printed address for people who cannot scan.
  const urlText = latin(opts.url);
  const urlSize = urlText.length > 48 ? 9 : 11;
  const urlW = regular.widthOfTextAtSize(urlText, urlSize);
  page.drawText(urlText, { x: Math.max(30, (W - urlW) / 2), y: qrY - 58, size: urlSize, font: regular, color: INK });

  return pdf.save();
}
