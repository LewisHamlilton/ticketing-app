export function localCinemaTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dateMatch || !timeMatch) throw new Error("Invalid local date or time.");
  const [, year, month, day] = dateMatch;
  const [, hour, minute] = timeMatch;
  const desired = Date.UTC(+year, +month - 1, +day, +hour, +minute);
  const valid = new Date(desired);
  if (
    valid.getUTCFullYear() !== +year ||
    valid.getUTCMonth() !== +month - 1 ||
    valid.getUTCDate() !== +day ||
    +hour > 23 ||
    +minute > 59
  ) {
    throw new Error("Invalid local date or time.");
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let guess = desired;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date(guess))
        .filter(({ type }) => type !== "literal")
        .map(({ type, value }) => [type, Number(value)]),
    );
    const representedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
    );
    const correction = desired - representedAsUtc;
    guess += correction;
    if (correction === 0) return new Date(guess);
  }
  throw new Error(`Could not resolve local time in ${timeZone}.`);
}
