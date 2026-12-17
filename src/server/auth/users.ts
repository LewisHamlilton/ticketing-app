import { auth, currentUser } from "@clerk/nextjs/server";
import { Prisma, type User } from "@/generated/prisma/client";
import { prisma } from "@/server/db/client";
import {
  normalizeClerkProfile,
  type ClerkProfile,
} from "@/features/auth/lib/clerk-profile";

export type UserSyncResult = "created" | "updated" | "stale" | "deleted";

export async function syncClerkProfile(
  tx: Prisma.TransactionClient,
  profile: ClerkProfile,
  eventTimestamp: bigint,
): Promise<UserSyncResult> {
  const tombstone = await tx.clerkWebhookEvent.findFirst({
    where: { clerkUserId: profile.clerkUserId, eventType: "user.deleted" },
    select: { id: true },
  });
  if (tombstone) return "deleted";

  const existing = await tx.user.findUnique({
    where: { clerkUserId: profile.clerkUserId },
  });
  if (existing?.status === "DEACTIVATED" || existing?.deletedAt) {
    return "deleted";
  }
  if (existing) {
    const staleUpdate =
      existing.clerkUpdatedAt !== null &&
      (profile.updatedAt < existing.clerkUpdatedAt ||
        (profile.updatedAt === existing.clerkUpdatedAt &&
          existing.clerkEventTimestamp !== null &&
          eventTimestamp <= existing.clerkEventTimestamp));
    if (staleUpdate) return "stale";
  }

  const data = {
    clerkUserId: profile.clerkUserId,
    email: profile.email,
    emailVerified: profile.emailVerified ? new Date() : null,
    firstName: profile.firstName,
    lastName: profile.lastName,
    name: profile.name,
    image: profile.imageUrl,
    profileImageUrl: profile.imageUrl,
    clerkUpdatedAt: profile.updatedAt,
    clerkEventTimestamp: eventTimestamp,
  };

  if (!existing) {
    await tx.user.create({ data });
    return "created";
  }
  await tx.user.update({ where: { id: existing.id }, data });
  return "updated";
}

export async function deactivateClerkUser(
  tx: Prisma.TransactionClient,
  clerkUserId: string,
  eventTimestamp: bigint,
): Promise<string | null> {
  const existing = await tx.user.findUnique({
    where: { clerkUserId },
    select: { id: true },
  });
  if (!existing) return null;
  await tx.user.update({
    where: { id: existing.id },
    data: {
      status: "DEACTIVATED",
      deletedAt: new Date(),
      email: null,
      emailVerified: null,
      firstName: null,
      lastName: null,
      name: null,
      image: null,
      profileImageUrl: null,
      clerkUpdatedAt: eventTimestamp,
      clerkEventTimestamp: eventTimestamp,
    },
  });
  return existing.id;
}

function profilePayloadFromCurrentUser(
  user: NonNullable<Awaited<ReturnType<typeof currentUser>>>,
) {
  return {
    id: user.id,
    primary_email_address_id: user.primaryEmailAddressId,
    email_addresses: user.emailAddresses.map((address) => ({
      id: address.id,
      email_address: address.emailAddress,
      verification: { status: address.verification?.status ?? "unverified" },
    })),
    first_name: user.firstName,
    last_name: user.lastName,
    image_url: user.imageUrl,
    updated_at: user.updatedAt,
  };
}

export class AuthUnavailableError extends Error {
  constructor() {
    super("Clerk authentication is not configured.");
    this.name = "AuthUnavailableError";
  }
}

export class LocalAccountUnavailableError extends Error {
  constructor() {
    super("The local CineView account is unavailable.");
    this.name = "LocalAccountUnavailableError";
  }
}

export async function getCurrentUser(): Promise<User | null> {
  if (
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    !process.env.CLERK_SECRET_KEY?.trim()
  ) {
    return null;
  }
  const { userId } = await auth();
  if (!userId) return null;

  const existing = await prisma.user.findUnique({
    where: { clerkUserId: userId },
  });
  if (existing) {
    if (existing.status !== "ACTIVE" || existing.deletedAt) {
      throw new LocalAccountUnavailableError();
    }
    return existing;
  }

  const clerkUser = await currentUser();
  if (!clerkUser || clerkUser.id !== userId) {
    throw new LocalAccountUnavailableError();
  }
  let profile: ClerkProfile;
  try {
    profile = normalizeClerkProfile(profilePayloadFromCurrentUser(clerkUser), {
      requireVerifiedEmail: true,
    });
  } catch {
    throw new LocalAccountUnavailableError();
  }
  try {
    await prisma.$transaction(async (tx) => {
      const result = await syncClerkProfile(tx, profile, BigInt(Date.now()));
      if (result === "created") {
        const created = await tx.user.findUnique({
          where: { clerkUserId: userId },
          select: { id: true },
        });
        await tx.auditLog.create({
          data: {
            userId: created?.id,
            action: "identity.created",
            entityType: "User",
            entityId: created?.id,
            metadata: { source: "authenticated_fallback" },
          },
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new LocalAccountUnavailableError();
    }
    throw error;
  }

  const provisioned = await prisma.user.findUnique({
    where: { clerkUserId: userId },
  });
  if (
    !provisioned ||
    provisioned.status !== "ACTIVE" ||
    provisioned.deletedAt
  ) {
    throw new LocalAccountUnavailableError();
  }
  return provisioned;
}
