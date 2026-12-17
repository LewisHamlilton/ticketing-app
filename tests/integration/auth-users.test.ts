import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { normalizeClerkProfile } from "@/features/auth/lib/clerk-profile";
import { prisma } from "@/server/db/client";
import { deactivateClerkUser, syncClerkProfile } from "@/server/auth/users";

const testRun = `test_${Date.now()}_${Math.random().toString(36).slice(2)}`;
const clerkUserId = `user_${testRun}`;
const testEmail = `${testRun}@example.test`;
const deletedClerkUserId = `user_deleted_${testRun}`;

function payload(updatedAt: number, email = testEmail) {
  return {
    id: clerkUserId,
    primary_email_address_id: "email_primary",
    email_addresses: [
      {
        id: "email_primary",
        email_address: email,
        verification: { status: "verified" },
      },
    ],
    first_name: "Test",
    last_name: "Customer",
    image_url: null,
    updated_at: updatedAt,
    role: "ADMIN",
  };
}

describe("Clerk local account synchronization", () => {
  afterAll(async () => {
    await prisma.clerkWebhookEvent.deleteMany({
      where: { clerkUserId: { in: [clerkUserId, deletedClerkUserId] } },
    });
    await prisma.user.deleteMany({
      where: { clerkUserId: { in: [clerkUserId, deletedClerkUserId] } },
    });
    await prisma.$disconnect();
  });

  it("creates a customer from verified Clerk identity without trusting role input", async () => {
    const profile = normalizeClerkProfile(payload(1_700_000_000_000), {
      requireVerifiedEmail: true,
    });
    const result = await prisma.$transaction((tx) =>
      syncClerkProfile(tx, profile, 1_700_000_000_001n),
    );
    const user = await prisma.user.findUnique({ where: { clerkUserId } });
    expect(result).toBe("created");
    expect(user).toMatchObject({
      clerkUserId,
      email: testEmail,
      role: "CUSTOMER",
      status: "ACTIVE",
    });
  });

  it("rejects stale profile updates", async () => {
    const staleProfile = normalizeClerkProfile(
      payload(1_699_999_999_000, "stale@example.test"),
    );
    const result = await prisma.$transaction((tx) =>
      syncClerkProfile(tx, staleProfile, 1_700_000_000_002n),
    );
    const user = await prisma.user.findUnique({ where: { clerkUserId } });
    expect(result).toBe("stale");
    expect(user?.email).toBe(testEmail);
  });

  it("deactivates deleted identities without removing their local row", async () => {
    const before = await prisma.user.findUnique({ where: { clerkUserId } });
    expect(before).not.toBeNull();
    if (!before) return;
    await prisma.$transaction((tx) =>
      deactivateClerkUser(tx, clerkUserId, 1_700_000_000_003n),
    );
    const after = await prisma.user.findUnique({ where: { clerkUserId } });
    expect(after).toMatchObject({
      id: before.id,
      status: "DEACTIVATED",
      email: null,
      name: null,
    });
    const delayedProfile = normalizeClerkProfile(payload(1_800_000_000_000));
    const result = await prisma.$transaction((tx) =>
      syncClerkProfile(tx, delayedProfile, 1_800_000_000_001n),
    );
    expect(result).toBe("deleted");
  });

  it("keeps deletion tombstones from restoring an identity", async () => {
    const deletedAt = BigInt(Date.now());
    await prisma.clerkWebhookEvent.create({
      data: {
        id: `evt_${testRun}`,
        clerkUserId: deletedClerkUserId,
        eventType: "user.deleted",
        eventTimestamp: deletedAt,
      },
    });
    const profile = normalizeClerkProfile({
      ...payload(Date.now()),
      id: deletedClerkUserId,
      email_addresses: [],
      primary_email_address_id: null,
    });
    const result = await prisma.$transaction((tx) =>
      syncClerkProfile(tx, profile, deletedAt + 1n),
    );
    const user = await prisma.user.findUnique({
      where: { clerkUserId: deletedClerkUserId },
    });
    expect(result).toBe("deleted");
    expect(user).toBeNull();
  });
});
