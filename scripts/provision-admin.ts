import "dotenv/config";
import { prisma } from "../src/server/db/client";

async function main() {
  const clerkUserId = process.env.CLERK_USER_ID?.trim();
  if (!clerkUserId)
    throw new Error("Set CLERK_USER_ID to the verified Clerk user ID.");
  const user = await prisma.user.findUnique({ where: { clerkUserId } });
  if (!user || user.status !== "ACTIVE" || user.deletedAt) {
    throw new Error(
      "No active synchronized CineView account matches this Clerk user ID.",
    );
  }
  if (user.role !== "ADMIN") {
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } }),
      prisma.auditLog.create({
        data: {
          userId: null,
          action: "identity.admin_granted",
          entityType: "User",
          entityId: user.id,
          metadata: { source: "operator_script", targetUserId: user.id },
        },
      }),
    ]);
  }
  console.info(`Granted admin role to local user ${user.id}.`);
}

main().finally(async () => prisma.$disconnect());
