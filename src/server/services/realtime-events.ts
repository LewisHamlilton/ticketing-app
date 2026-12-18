import Redis from "ioredis";

export type AvailabilityEvent = {
  showtimeId: string;
  seatIds: string[];
  timestamp: string;
};

let publisher: Redis | undefined;
export function getRedisPublisher() {
  if (!process.env.REDIS_URL)
    throw new Error("REDIS_URL is required for realtime booking.");
  return (publisher ??= new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  }));
}

export async function cacheSeatHold(
  showtimeId: string,
  holdId: string,
  seatIds: string[],
  expiresAt: Date,
) {
  const client = getRedisPublisher();
  if (client.status === "wait") await client.connect();
  const ttl = Math.max(1, expiresAt.getTime() - Date.now());
  const pipeline = client.pipeline();
  for (const seatId of seatIds)
    pipeline.set(
      `cineview:showtime:${showtimeId}:seat:${seatId}`,
      holdId,
      "PX",
      ttl,
    );
  await pipeline.exec();
  await client.publish(
    "cineview:availability",
    JSON.stringify({
      showtimeId,
      seatIds,
      timestamp: new Date().toISOString(),
    } satisfies AvailabilityEvent),
  );
}

export async function clearSeatHoldCache(
  showtimeId: string,
  seatIds: string[],
) {
  const client = getRedisPublisher();
  if (client.status === "wait") await client.connect();
  const pipeline = client.pipeline();
  for (const seatId of seatIds)
    pipeline.del(`cineview:showtime:${showtimeId}:seat:${seatId}`);
  await pipeline.exec();
  await client.publish(
    "cineview:availability",
    JSON.stringify({
      showtimeId,
      seatIds,
      timestamp: new Date().toISOString(),
    } satisfies AvailabilityEvent),
  );
}
