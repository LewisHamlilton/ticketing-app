"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import {
  requireAdmin,
  requireVenueLayoutManager,
} from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { AuditoriumFormat } from "@/generated/prisma/client";
import { saveLayout, schedule } from "@/features/admin/layout";
import { retryRefundAsAdmin } from "@/server/services/payments";
import { cancelBooking } from "@/server/services/cancellations";
export async function manage(f: FormData) {
  const str = (k: string) => z.string().trim().min(1).max(200).parse(f.get(k));
  const num = (k: string) =>
    z.coerce.number().int().min(0).max(100000000).parse(str(k));
  const id = String(f.get("id") || "");
  const tab = str("tab");
  const admin =
    tab === "Builder"
      ? await requireVenueLayoutManager(str("hall"))
      : await requireAdmin();
  const active = f.has("active");
  const currency = () =>
    z
      .string()
      .regex(/^[A-Z]{3}$/)
      .parse(str("currency"));
  let dest = "/admin?tab=" + encodeURIComponent(tab);
  try {
    const result = await prisma.$transaction(async (tx) => {
      async function change() {
        switch (tab) {
          case "Movies": {
            const data = {
              title: str("title"),
              slug: z
                .string()
                .regex(/^[a-z0-9-]+$/)
                .parse(str("slug")),
              runtimeMinutes: z
                .number()
                .int()
                .min(1)
                .max(600)
                .parse(num("minutes")),
              synopsis: String(f.get("synopsis") ?? "").slice(0, 3000),
            };
            return id
              ? tx.movie.update({ where: { id }, data })
              : tx.movie.create({ data });
          }
          case "Cinemas": {
            const data = {
              name: str("name"),
              cityId: str("city"),
              address: str("address"),
              timezone: str("timezone"),
              isActive: active,
              slug: z
                .string()
                .regex(/^[a-z0-9-]+$/)
                .parse(str("slug")),
            };
            new Intl.DateTimeFormat("en", { timeZone: data.timezone });
            return id
              ? tx.cinema.update({ where: { id }, data })
              : tx.cinema.create({ data });
          }
          case "Auditoriums": {
            const data = {
              name: str("name"),
              code: str("code"),
              format: z.enum(AuditoriumFormat).parse(str("format")),
            };
            return id
              ? tx.auditorium.update({ where: { id }, data })
              : tx.auditorium.create({
                  data:
                    str("venueType") === "event"
                      ? {
                          ...data,
                          eventVenueId: str("eventVenue"),
                          cinemaId: null,
                        }
                      : {
                          ...data,
                          cinemaId: str("cinema"),
                          eventVenueId: null,
                        },
                });
          }
          case "Support": {
            const status = z
              .enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"])
              .parse(str("status"));
            const supportCase = await tx.supportCase.update({
              where: { id },
              data: { status },
            });
            const reply = String(f.get("reply") ?? "")
              .trim()
              .slice(0, 4000);
            if (reply)
              await tx.supportMessage.create({
                data: { caseId: id, authorId: admin.id, body: reply },
              });
            return supportCase;
          }
          case "Organizers": {
            const venueId = str("eventVenue");
            const organizerUser = str("organizerUser");
            const linked = await tx.user.findFirst({
              where: {
                id: organizerUser,
                clerkUserId: { not: null },
                status: "ACTIVE",
                deletedAt: null,
              },
              select: { id: true },
            });
            if (!linked)
              throw new Error("Organizer must be an active Clerk-linked user.");
            await tx.eventVenueOrganizer.create({
              data: { eventVenueId: venueId, userId: linked.id },
            });
            return { id: `${venueId}:${linked.id}` };
          }
          case "Builder":
            return {
              id: await saveLayout(
                tx,
                str("hall"),
                String(f.get("plan")),
                str("mode") === "publish",
              ),
            };
          case "Schedule": {
            const movieId =
              z
                .string()
                .max(200)
                .parse(String(f.get("movie") ?? "").trim()) || null;
            const eventId =
              z
                .string()
                .max(200)
                .parse(String(f.get("event") ?? "").trim()) || null;
            return {
              id: await schedule(
                tx,
                str("version"),
                movieId,
                new Date(str("start") + "Z"),
                currency(),
                BigInt(num("price")),
                eventId,
              ),
            };
          }
          case "Pricing": {
            const data = {
              name: str("name"),
              code: str("code"),
              priceAdjustmentMinor: BigInt(num("price")),
            };
            return id
              ? tx.seatCategory.update({ where: { id }, data })
              : tx.seatCategory.create({ data });
          }
          case "Concessions": {
            const data = {
              name: str("name"),
              sku: str("sku"),
              priceMinor: BigInt(num("price")),
              currency: currency(),
              isAvailable: active,
            };
            return id
              ? tx.foodItem.update({ where: { id }, data })
              : tx.foodItem.create({
                  data: { ...data, cinemaId: str("cinema") },
                });
          }
          case "Coupons": {
            if (id)
              return tx.coupon.update({
                where: { id },
                data: { isActive: active },
              });
            return tx.coupon.create({
              data: {
                code: str("code").toUpperCase(),
                discountType: "PERCENTAGE",
                percentageBasisPoints: z
                  .number()
                  .min(1)
                  .max(10000)
                  .parse(num("discount")),
                startsAt: new Date(),
                endsAt: new Date(str("end") + "Z"),
                isActive: active,
              },
            });
          }
          case "Users": {
            if (id === admin.id) throw Error();
            return tx.user.update({
              where: {
                id,
                status: "ACTIVE",
                deletedAt: null,
                AND: [{ clerkUserId: { not: null } }],
              },
              data: { role: z.enum(["CUSTOMER", "ADMIN"]).parse(str("role")) },
            });
          }
          case "Bookings":
          case "Refunds":
            return { id };
          default:
            throw Error();
        }
      }
      const row = await change();
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action:
            "admin." +
            tab +
            "." +
            (tab === "Builder"
              ? str("mode")
              : tab === "Bookings" || tab === "Refunds"
                ? "requested"
                : id
                  ? "update"
                  : "create"),
          entityType: tab,
          entityId: row.id,
        },
      });
      return row.id;
    });
    if (tab === "Bookings") {
      const b = await prisma.booking.findUniqueOrThrow({ where: { id } });
      await cancelBooking(b.userId, id, admin.id);
    }
    if (
      tab === "Refunds" &&
      (await retryRefundAsAdmin(id))?.status !== "PROCESSED"
    )
      throw Error();
    if (tab === "Auditoriums")
      dest = "/admin?tab=Builder&hall=" + encodeURIComponent(result);
    if (tab === "Builder") dest += "&version=" + encodeURIComponent(result);
    if (tab === "Builder" && admin.role !== "ADMIN")
      dest = `/organizer/studio?hall=${encodeURIComponent(str("hall"))}&version=${encodeURIComponent(result)}&saved=1`;
    if (tab === "Schedule") dest += "&show=" + encodeURIComponent(result);
    dest += "&saved=1";
  } catch {
    dest += "&error=1";
  }
  redirect(dest);
}
