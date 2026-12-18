export function cancellationCutoffMinutes() {
  const cutoff = Number(process.env.BOOKING_CANCEL_CUTOFF_MINUTES ?? "120");
  if (!Number.isSafeInteger(cutoff) || cutoff < 0 || cutoff > 10080)
    return null;
  return cutoff;
}

export function canCancelAtShowtime(startsAt: Date, now = Date.now()) {
  const cutoff = cancellationCutoffMinutes();
  return cutoff !== null && startsAt.getTime() - now >= cutoff * 60_000;
}
