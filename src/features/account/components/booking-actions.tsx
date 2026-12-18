"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BookingActions({
  bookingId,
  canCancel,
  emailStatus,
}: {
  bookingId: string;
  canCancel: boolean;
  emailStatus: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"cancel" | "email" | null>(null);
  const [message, setMessage] = useState("");
  async function run(kind: "cancel" | "email") {
    if (
      kind === "cancel" &&
      !window.confirm(
        "Cancel this booking? Eligible bookings receive a full refund. This action revokes its tickets and releases the seats.",
      )
    ) {
      return;
    }
    setBusy(kind);
    setMessage("");
    try {
      const response = await fetch(
        `/api/bookings/${encodeURIComponent(bookingId)}/${kind === "cancel" ? "cancel" : "confirmation-email"}`,
        { method: "POST" },
      );
      const result = (await response.json()) as {
        error?: string;
        refund?: { status: string } | null;
        status?: string;
      };
      if (!response.ok)
        throw new Error(result.error ?? "Request could not be completed.");
      setMessage(
        kind === "cancel"
          ? `Booking cancelled. Refund status: ${result.refund?.status ?? "not applicable"}.`
          : `Confirmation email status: ${result.status ?? "pending"}.`,
      );
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Request could not be completed.",
      );
    } finally {
      setBusy(null);
    }
  }
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      {canCancel && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void run("cancel")}
          className="rounded-full border border-white/20 px-4 py-2 text-xs disabled:opacity-50"
        >
          {busy === "cancel" ? "Cancelling…" : "Cancel booking"}
        </button>
      )}
      {emailStatus !== "SENT" && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void run("email")}
          className="rounded-full border border-white/20 px-4 py-2 text-xs disabled:opacity-50"
        >
          {busy === "email" ? "Sending…" : "Send confirmation email"}
        </button>
      )}
      {message && (
        <p className="w-full text-xs text-white/65" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
