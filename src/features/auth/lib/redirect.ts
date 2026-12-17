import { z } from "zod";

const candidateSchema = z.string().trim().min(1).max(2048);
const origin = "https://cineview.invalid";

/** Restrict auth return targets to local absolute paths; reject protocol and slash tricks. */
export function safeReturnTo(value: unknown, fallback = "/") {
  const parsed = candidateSchema.safeParse(value);
  if (!parsed.success) return fallback;
  const candidate = parsed.data;
  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(candidate)
  ) {
    return fallback;
  }
  try {
    const url = new URL(candidate, origin);
    if (url.origin !== origin) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
