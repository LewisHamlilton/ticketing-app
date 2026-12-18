import { Badge } from "@/components/ui/badge";
import { EventQuickView } from "@/features/discovery/components/event-quick-view";
import { CalendarDays, MapPin, Music2 } from "lucide-react";
import Link from "next/link";
import type { DiscoveryEvent } from "@/features/discovery/lib/data";

export function EventCard({ event }: { event: DiscoveryEvent }) {
  const date =
    event.startsAt?.toLocaleDateString("en-SG", {
      day: "numeric",
      month: "short",
    }) ?? "Date TBA";
  return (
    <article className="group overflow-hidden rounded-2xl border border-white/[.09] bg-[#181718] transition hover:border-[#ed3b43]/40">
      <div className="relative flex aspect-[1.75] items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_80%,rgba(237,59,67,.42),transparent_48%),linear-gradient(140deg,#282025,#100f10)]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 [background-image:linear-gradient(transparent_0%,rgba(255,255,255,.18)_1px,transparent_2px),linear-gradient(90deg,transparent_0%,rgba(255,255,255,.12)_1px,transparent_2px)] [mask-image:linear-gradient(transparent,black)] [background-size:40px_26px] opacity-35"
        />
        <span className="relative flex size-16 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#ff8186] backdrop-blur">
          <Music2 aria-hidden="true" className="size-7" />
        </span>
        <Badge className="absolute top-3 left-3 border-[#ed3b43]/40 bg-[#ed3b43] text-white">
          {event.category.replaceAll("_", " ")}
        </Badge>
      </div>
      <div className="p-4">
        <Link
          href={`/events/${event.slug}`}
          className="font-semibold text-white hover:text-[#ff8186]"
        >
          {event.title}
        </Link>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/50">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {date}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-3.5" />
            {event.eventVenue.name}
          </span>
        </div>
        <EventQuickView
          title={event.title}
          category={event.category}
          date={
            event.startsAt?.toLocaleString("en-SG", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: event.eventVenue.timezone,
            }) ?? "Date TBA"
          }
          venue={event.eventVenue.name}
          city={event.eventVenue.city.name}
          description={event.description}
        />
      </div>
    </article>
  );
}
