import { requireTicketOwner } from "@/server/auth/authorization";

export default async function TicketPage({
  params,
}: PageProps<"/tickets/[ticketId]">) {
  const { ticketId } = await params;
  await requireTicketOwner(ticketId);
  return (
    <main className="min-h-screen px-5 py-16 text-white">
      <h1 className="text-2xl font-semibold">Ticket</h1>
      <p className="mt-3 text-white/60">
        Tickets are not available until booking is implemented.
      </p>
    </main>
  );
}
