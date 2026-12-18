import "dotenv/config";
import { createServer } from "node:http";
import { verifyToken } from "@clerk/backend";
import { Server } from "socket.io";
import Redis from "ioredis";
import { prisma } from "@/server/db/client";
import { expireDueSeatHolds } from "@/server/services/seat-holds";
import type { AvailabilityEvent } from "@/server/services/realtime-events";

const port = Number(process.env.REALTIME_PORT ?? 3001);
const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const secretKey = process.env.CLERK_SECRET_KEY;
const redisUrl = process.env.REDIS_URL;
if (!secretKey || !redisUrl)
  throw new Error(
    "CLERK_SECRET_KEY and REDIS_URL are required by the realtime server.",
  );

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: { origin, credentials: true },
  transports: ["websocket", "polling"],
});
const subscriber = new Redis(redisUrl, { maxRetriesPerRequest: 1 });

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (typeof token !== "string" || !token)
    return next(new Error("Authentication required"));
  try {
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub) return next(new Error("Invalid session"));
    const localUser = await prisma.user.findUnique({
      where: { clerkUserId: claims.sub },
      select: { id: true, status: true, deletedAt: true },
    });
    if (!localUser || localUser.status !== "ACTIVE" || localUser.deletedAt) {
      return next(new Error("CineView account is unavailable"));
    }
    socket.data.userId = localUser.id;
    socket.data.clerkUserId = claims.sub;
    next();
  } catch {
    next(new Error("Invalid or expired session"));
  }
});

io.on("connection", (socket) => {
  socket.on(
    "showtime:join",
    async (
      showtimeId: unknown,
      acknowledge?: (result: { ok: boolean }) => void,
    ) => {
      if (typeof showtimeId !== "string" || showtimeId.length > 100)
        return acknowledge?.({ ok: false });
      const exists = await prisma.showtime
        .findFirst({
          where: { id: showtimeId, status: "SCHEDULED" },
          select: { id: true },
        })
        .catch(() => null);
      if (!exists) return acknowledge?.({ ok: false });
      await socket.join(`showtime:${showtimeId}`);
      acknowledge?.({ ok: true });
      socket.emit("showtime:joined", { showtimeId });
    },
  );
});

subscriber.subscribe("cineview:availability").catch((error: unknown) => {
  console.error(
    "Realtime Redis subscription failed",
    error instanceof Error ? error.message : "unknown error",
  );
});
subscriber.on("message", (channel, raw) => {
  if (channel !== "cineview:availability") return;
  try {
    const event = JSON.parse(raw) as AvailabilityEvent;
    if (!event.showtimeId || !Array.isArray(event.seatIds)) return;
    io.to(`showtime:${event.showtimeId}`).emit("availability:changed", event);
  } catch {
    // Ignore malformed publisher messages; the next database reconciliation is authoritative.
  }
});

const expiryTimer = setInterval(() => {
  void expireDueSeatHolds().catch((error: unknown) =>
    console.error(
      "Seat hold expiry pass failed",
      error instanceof Error ? error.message : "unknown error",
    ),
  );
}, 10_000);
expiryTimer.unref();

httpServer.listen(port, () =>
  console.log(`CineView realtime server listening on ${port}`),
);

async function shutdown() {
  clearInterval(expiryTimer);
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await subscriber.quit();
  await prisma.$disconnect();
}
process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
