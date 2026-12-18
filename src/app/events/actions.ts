"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import {
  cancelDemoEventAdmission,
  reserveEventAdmission,
} from "@/server/services/event-admission";

export async function reserveDemoAdmission(formData: FormData) {
  const user = await requireAuth("/events");
  const occurrenceId = z
    .string()
    .min(1)
    .max(100)
    .parse(formData.get("occurrenceId"));
  const quantity = z.coerce
    .number()
    .int()
    .min(1)
    .max(8)
    .parse(formData.get("quantity"));
  if (process.env.APP_MODE !== "demo")
    throw new Error("General admission demo checkout is unavailable.");
  const order = await reserveEventAdmission(user.id, occurrenceId, quantity);
  redirect(
    `/events/${encodeURIComponent((await prisma.eventOccurrence.findUniqueOrThrow({ where: { id: occurrenceId }, select: { event: { select: { slug: true } } } })).event.slug)}?order=${encodeURIComponent(order.reference)}`,
  );
}

export async function cancelDemoAdmission(formData: FormData) {
  const user = await requireAuth("/events");
  const orderId = z.string().min(1).max(100).parse(formData.get("orderId"));
  if (process.env.APP_MODE !== "demo")
    throw new Error("Demo reservation cancellation is unavailable.");
  const order = await cancelDemoEventAdmission(user.id, orderId);
  redirect(
    `/events/${encodeURIComponent(order.occurrence.event.slug)}?order=${encodeURIComponent(order.reference)}&cancelled=1`,
  );
}
