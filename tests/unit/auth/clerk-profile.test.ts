import { describe, expect, it } from "vitest";
import {
  ClerkProfileError,
  normalizeClerkProfile,
} from "@/features/auth/lib/clerk-profile";

const base = {
  id: "user_test_123",
  primary_email_address_id: "email_1",
  email_addresses: [
    {
      id: "email_1",
      email_address: "Person@Example.com",
      verification: { status: "verified" },
    },
  ],
  first_name: "  Ada ",
  last_name: "Lovelace ",
  image_url: "https://images.example.test/avatar.png",
  updated_at: 1_700_000_000_000,
};

describe("normalizeClerkProfile", () => {
  it("normalizes only Clerk's primary email and profile fields", () => {
    expect(
      normalizeClerkProfile(base, { requireVerifiedEmail: true }),
    ).toMatchObject({
      clerkUserId: "user_test_123",
      email: "person@example.com",
      emailVerified: true,
      name: "Ada Lovelace",
      updatedAt: 1_700_000_000_000n,
    });
  });

  it("requires verified primary email for local account provisioning", () => {
    expect(() =>
      normalizeClerkProfile(
        { ...base, email_addresses: [] },
        { requireVerifiedEmail: true },
      ),
    ).toThrow(ClerkProfileError);
  });

  it("rejects malformed or untrusted payloads", () => {
    expect(() =>
      normalizeClerkProfile({ ...base, role: "ADMIN" }),
    ).not.toThrow();
    expect(normalizeClerkProfile({ ...base, role: "ADMIN" }).clerkUserId).toBe(
      "user_test_123",
    );
    expect(() => normalizeClerkProfile({ id: "x", updated_at: "now" })).toThrow(
      ClerkProfileError,
    );
  });
});
