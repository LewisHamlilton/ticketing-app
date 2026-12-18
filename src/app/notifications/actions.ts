"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
export async function markNotificationRead(form: FormData) {
  const user = await requireAuth("/notifications");
  const id = z.string().min(1).max(100).parse(form.get("id"));
  await prisma.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  redirect("/notifications");
}
