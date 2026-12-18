"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";

export async function createSupportCase(form: FormData) {
  const user = await requireAuth("/support");
  const subject = z.string().trim().min(4).max(160).parse(form.get("subject"));
  const body = z.string().trim().min(10).max(4000).parse(form.get("body"));
  const item = await prisma.supportCase.create({
    data: {
      userId: user.id,
      subject,
      messages: { create: { authorId: user.id, body } },
    },
  });
  redirect(`/support?case=${item.id}`);
}

export async function replyToSupportCase(form: FormData) {
  const user = await requireAuth("/support");
  const caseId = z.string().min(1).max(100).parse(form.get("caseId"));
  const body = z.string().trim().min(2).max(4000).parse(form.get("body"));
  await prisma.$transaction(async (tx) => {
    const item = await tx.supportCase.findFirst({
      where: {
        id: caseId,
        userId: user.id,
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    });
    if (!item) throw new Error("Support case is unavailable.");
    await tx.supportMessage.create({
      data: { caseId, authorId: user.id, body },
    });
    await tx.supportCase.update({
      where: { id: caseId },
      data: { updatedAt: new Date() },
    });
  });
  redirect(`/support?case=${caseId}`);
}
