import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import type { getTicketPdfData } from "@/server/services/tickets";

type TicketPdfData = Awaited<ReturnType<typeof getTicketPdfData>>;

function pdfText(value: string) {
  return value.replace(/[^\x20-\x7E]/g, "?");
}

async function loadPosterBytes(posterPath: string | null) {
  if (!posterPath) return null;
  if (posterPath.startsWith("/")) {
    const relative = normalize(posterPath).replace(
      /^([/\\]|\.\.(?:[/\\]|$))+/,
      "",
    );
    try {
      return await readFile(join(process.cwd(), "public", relative));
    } catch {
      return null;
    }
  }
  try {
    const url = new URL(posterPath);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "image.tmdb.org" ||
      !url.pathname.startsWith("/t/p/")
    )
      return null;
    const response = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      cache: "force-cache",
    });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") ?? "";
    if (
      !contentType.startsWith("image/jpeg") &&
      !contentType.startsWith("image/png")
    )
      return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}

export async function createTicketPdf(data: TicketPdfData) {
  const document = await PDFDocument.create();
  const page = document.addPage([595.28, 841.89]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.07, 0.075);
  const muted = rgb(0.39, 0.37, 0.38);
  const accent = rgb(0.91, 0.23, 0.26);
  const white = rgb(1, 1, 1);
  const pageWidth = page.getWidth();

  page.drawRectangle({
    x: 0,
    y: 760,
    width: pageWidth,
    height: 82,
    color: ink,
  });
  page.drawText("CINEVIEW 3D", {
    x: 42,
    y: 805,
    size: 13,
    font: bold,
    color: white,
  });
  page.drawText("DIGITAL CINEMA TICKET", {
    x: 42,
    y: 782,
    size: 9,
    font: regular,
    color: rgb(0.83, 0.8, 0.81),
  });
  page.drawRectangle({
    x: pageWidth - 56,
    y: 760,
    width: 56,
    height: 82,
    color: accent,
  });
  page.drawText("ADMIT", {
    x: pageWidth - 48,
    y: 799,
    size: 9,
    font: bold,
    color: white,
  });
  page.drawText("ONE", {
    x: pageWidth - 45,
    y: 780,
    size: 9,
    font: bold,
    color: white,
  });

  const posterBytes = await loadPosterBytes(data.posterPath);
  if (posterBytes) {
    try {
      const poster = await document.embedJpg(posterBytes);
      const scale = Math.min(146 / poster.width, 206 / poster.height);
      const width = poster.width * scale;
      const height = poster.height * scale;
      page.drawImage(poster, {
        x: 42,
        y: 532 + (206 - height) / 2,
        width,
        height,
      });
    } catch {
      try {
        const poster = await document.embedPng(posterBytes);
        const scale = Math.min(146 / poster.width, 206 / poster.height);
        const width = poster.width * scale;
        const height = poster.height * scale;
        page.drawImage(poster, {
          x: 42,
          y: 532 + (206 - height) / 2,
          width,
          height,
        });
      } catch {
        // Artwork is optional; ticket details and validation remain available.
      }
    }
  }

  const textX = posterBytes ? 208 : 42;
  page.drawText(pdfText(data.movieTitle), {
    x: textX,
    y: 710,
    size: 20,
    font: bold,
    color: ink,
    maxWidth: pageWidth - textX - 42,
    lineHeight: 25,
  });
  const details = [
    ["CINEMA", data.cinemaName],
    ["AUDITORIUM", data.auditoriumName],
    [
      "DATE & SHOWTIME",
      new Intl.DateTimeFormat("en", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: data.timezone,
      }).format(data.dateTime),
    ],
    ["FORMAT", data.projectionFormat],
  ];
  let y = 665;
  for (const [label, value] of details) {
    page.drawText(label!, { x: textX, y, size: 7, font: bold, color: accent });
    page.drawText(pdfText(value!), {
      x: textX,
      y: y - 16,
      size: 10,
      font: regular,
      color: ink,
      maxWidth: pageWidth - textX - 42,
    });
    y -= 48;
  }

  page.drawRectangle({
    x: 42,
    y: 354,
    width: pageWidth - 84,
    height: 102,
    color: rgb(0.96, 0.95, 0.95),
  });
  page.drawText("SEATS", { x: 58, y: 433, size: 7, font: bold, color: accent });
  page.drawText(pdfText(data.seats.join("  /  ")), {
    x: 58,
    y: 412,
    size: 14,
    font: bold,
    color: ink,
    maxWidth: pageWidth - 116,
  });
  page.drawText("BOOKING REFERENCE", {
    x: 58,
    y: 384,
    size: 7,
    font: bold,
    color: accent,
  });
  page.drawText(pdfText(data.bookingReference), {
    x: 58,
    y: 365,
    size: 11,
    font: bold,
    color: ink,
  });

  page.drawText("FOOD ORDER", {
    x: 42,
    y: 327,
    size: 7,
    font: bold,
    color: accent,
  });
  const foodText = data.foodItems.length
    ? data.foodItems
        .map((item) => `${item.quantity} x ${item.name}`)
        .join("  /  ")
    : "No food or beverages on this booking";
  page.drawText(pdfText(foodText), {
    x: 42,
    y: 309,
    size: 9,
    font: regular,
    color: ink,
    maxWidth: pageWidth - 84,
  });

  page.drawText("AMOUNT PAID", {
    x: 42,
    y: 266,
    size: 7,
    font: bold,
    color: accent,
  });
  page.drawText(
    `${data.currency} ${(Number(data.amountPaidMinor) / 100).toFixed(2)}`,
    { x: 42, y: 242, size: 16, font: bold, color: ink },
  );
  page.drawText(`Ticket ${pdfText(data.ticketCode)}`, {
    x: 42,
    y: 222,
    size: 8,
    font: regular,
    color: muted,
  });
  page.drawText(`Booking ID ${pdfText(data.bookingId)}`, {
    x: 42,
    y: 205,
    size: 8,
    font: regular,
    color: muted,
    maxWidth: pageWidth - 240,
  });
  if (data.refunds.length) {
    page.drawText(
      `Refund status: ${pdfText(data.refunds.map((refund) => refund.status).join(", "))}`,
      {
        x: 42,
        y: 188,
        size: 8,
        font: regular,
        color: muted,
        maxWidth: pageWidth - 240,
      },
    );
  }

  const qrPng = await QRCode.toBuffer(data.qrToken, {
    type: "png",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 192,
  });
  const qr = await document.embedPng(qrPng);
  page.drawImage(qr, { x: pageWidth - 176, y: 135, width: 124, height: 124 });
  page.drawText("Show this code at the cinema entrance", {
    x: pageWidth - 200,
    y: 121,
    size: 7,
    font: regular,
    color: muted,
  });
  page.drawText(
    "QR is a secure admission token. Do not share or post it publicly.",
    {
      x: 42,
      y: 166,
      size: 8,
      font: regular,
      color: muted,
      maxWidth: pageWidth - 240,
    },
  );
  page.drawText(
    "Keep this ticket ready before entering. Duplicate scans are rejected.",
    {
      x: 42,
      y: 148,
      size: 8,
      font: regular,
      color: muted,
      maxWidth: pageWidth - 240,
    },
  );
  page.drawLine({
    start: { x: 42, y: 93 },
    end: { x: pageWidth - 42, y: 93 },
    thickness: 0.7,
    color: rgb(0.87, 0.85, 0.86),
  });
  page.drawText("CineView 3D tickets are valid for one admission only.", {
    x: 42,
    y: 73,
    size: 8,
    font: regular,
    color: muted,
  });
  const bytes = await document.save();
  return new Uint8Array(bytes);
}
