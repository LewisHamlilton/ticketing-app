import { z } from "zod";

const emailAddressSchema = z.object({
  id: z.string().min(1),
  email_address: z.email(),
  verification: z.object({ status: z.string() }).nullable().optional(),
});

export const clerkUserPayloadSchema = z.object({
  id: z.string().min(1),
  primary_email_address_id: z.string().nullable().optional(),
  email_addresses: z.array(emailAddressSchema).default([]),
  first_name: z.string().nullable().optional(),
  last_name: z.string().nullable().optional(),
  image_url: z.url().nullable().optional(),
  updated_at: z.number().int().nonnegative(),
});

export type ClerkUserPayload = z.input<typeof clerkUserPayloadSchema>;
export type ClerkProfile = {
  clerkUserId: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  name: string | null;
  imageUrl: string | null;
  updatedAt: bigint;
};

export class ClerkProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClerkProfileError";
  }
}

export function normalizeClerkProfile(
  payload: unknown,
  options: { requireVerifiedEmail?: boolean } = {},
): ClerkProfile {
  const parsed = clerkUserPayloadSchema.safeParse(payload);
  if (!parsed.success)
    throw new ClerkProfileError("Invalid Clerk user profile.");
  const user = parsed.data;
  const primary = user.email_addresses.find(
    (address) => address.id === user.primary_email_address_id,
  );
  const emailVerified = primary?.verification?.status === "verified";
  if (options.requireVerifiedEmail && (!primary || !emailVerified)) {
    throw new ClerkProfileError(
      "A verified primary email address is required.",
    );
  }
  const firstName = user.first_name?.trim() || null;
  const lastName = user.last_name?.trim() || null;
  const name = [firstName, lastName].filter(Boolean).join(" ") || null;
  return {
    clerkUserId: user.id,
    email: primary?.email_address.toLowerCase() ?? null,
    emailVerified,
    firstName,
    lastName,
    name,
    imageUrl: user.image_url ?? null,
    updatedAt: BigInt(user.updated_at),
  };
}
