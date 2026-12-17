import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { normalizeClerkProfile } from "@/features/auth/lib/clerk-profile";
import { prisma } from "@/server/db/client";
import { deactivateClerkUser, syncClerkProfile } from "@/server/auth/users";

export async function POST(request: NextRequest) {
  if (!process.env.CLERK_WEBHOOK_SIGNING_SECRET?.trim()) {
    return Response.json(
      { error: "Webhook is not configured." },
      { status: 503 },
    );
  }
  let event: {
    type: string;
    data: Record<string, unknown>;
    timestamp: number;
    instance_id?: string;
  };
  try {
    event = (await verifyWebhook(request)) as typeof event;
  } catch {
    return Response.json(
      { error: "Invalid webhook signature." },
      { status: 400 },
    );
  }
  const eventId =
    request.headers.get("svix-id") ?? request.headers.get("webhook-id");
  if (!eventId || !Number.isSafeInteger(event.timestamp)) {
    return Response.json(
      { error: "Invalid webhook envelope." },
      { status: 400 },
    );
  }
  if (!["user.created", "user.updated", "user.deleted"].includes(event.type)) {
    return Response.json({ received: true, ignored: true });
  }
  const clerkUserId = typeof event.data.id === "string" ? event.data.id : "";
  if (!clerkUserId)
    return Response.json({ error: "Invalid user event." }, { status: 400 });
  try {
    await prisma.$transaction(async (tx) => {
      await tx.clerkWebhookEvent.create({
        data: {
          id: eventId,
          clerkUserId,
          eventType: event.type,
          eventTimestamp: BigInt(event.timestamp),
        },
      });
      if (event.type === "user.deleted") {
        const localUserId = await deactivateClerkUser(
          tx,
          clerkUserId,
          BigInt(event.timestamp),
        );
        if (localUserId) {
          await tx.auditLog.create({
            data: {
              userId: localUserId,
              action: "identity.deleted",
              entityType: "User",
              entityId: localUserId,
              metadata: { source: "clerk_webhook" },
            },
          });
        }
        return;
      }
      const profile = normalizeClerkProfile(event.data);
      const existing = await tx.user.findUnique({
        where: { clerkUserId },
        select: { id: true },
      });
      if (existing) {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${existing.id} FOR UPDATE`;
      }
      const syncResult = await syncClerkProfile(
        tx,
        profile,
        BigInt(event.timestamp),
      );
      if (syncResult === "created" || syncResult === "updated") {
        const synchronized = await tx.user.findUnique({
          where: { clerkUserId },
          select: { id: true },
        });
        await tx.auditLog.create({
          data: {
            userId: synchronized?.id,
            action: `identity.${syncResult}`,
            entityType: "User",
            entityId: synchronized?.id,
            metadata: { source: "clerk_webhook" },
          },
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const duplicateEvent = await prisma.clerkWebhookEvent.findUnique({
        where: { id: eventId },
        select: { id: true },
      });
      if (duplicateEvent) {
        return Response.json({ received: true, duplicate: true });
      }
    }
    console.error("Clerk webhook processing failed.", {
      eventType: event.type,
    });
    return Response.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
  return Response.json({ received: true });
}
