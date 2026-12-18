import "dotenv/config";
import { it, expect } from "vitest";
import { prisma } from "@/server/db/client";
import { preset } from "@/features/admin/plan";
import { saveLayout, schedule } from "@/features/admin/layout";
it("pins scheduled seats to a published version across edits", async () => {
  const rollback = new Error("studio fixture rollback");
  await expect(
    prisma.$transaction(async (tx) => {
      const cinema = await tx.cinema.findFirstOrThrow();
      const movie = await tx.movie.findFirstOrThrow();
      const hall = await tx.auditorium.create({
        data: {
          name: "Studio test",
          code: crypto.randomUUID(),
          cinemaId: cinema.id,
        },
      });
      const p = preset("standard", "category-standard");
      const save = (publish: boolean) =>
        saveLayout(tx, hall.id, JSON.stringify(p), publish);
      const start = new Date(Date.now() + 86400000);
      const book = (id: string) =>
        schedule(tx, id, movie.id, start, "SGD", 1200n);
      await expect(book(await save(false))).rejects.toThrow();
      const first = await save(true);
      const showtimeId = await book(first);
      p.seats.pop();
      const next = await save(true);
      await expect(book(next)).rejects.toThrow("conflict");
      expect(
        await tx.showtimeSeat.count({
          where: { showtimeId, layoutVersionId: first },
        }),
      ).toBe(140);
      expect(await tx.seat.count({ where: { layoutVersionId: next } })).toBe(
        139,
      );
      throw rollback;
    }),
  ).rejects.toBe(rollback);
});
