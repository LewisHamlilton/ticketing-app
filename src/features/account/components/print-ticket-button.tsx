"use client";

export function PrintTicketButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium hover:border-white/30 print:hidden"
    >
      Print ticket
    </button>
  );
}
