import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth/authorization";
import { TicketAccessError, getTicketPdfData } from "@/server/services/tickets";
import { createTicketPdf } from "@/server/services/ticket-pdf";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  const user = await getCurrentUser().catch(() => null);
  if (!user)
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  const { ticketId } = await params;
  try {
    const data = await getTicketPdfData(user.id, ticketId);
    const pdf = await createTicketPdf(data);
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="CineView-${data.ticketCode}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof TicketAccessError)
      return NextResponse.json(
        { error: "Ticket is unavailable." },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Ticket PDF could not be created." },
      { status: 503 },
    );
  }
}
