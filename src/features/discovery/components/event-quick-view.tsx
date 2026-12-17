"use client";

import { CalendarDays, MapPin } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

export function EventQuickView({
  title,
  category,
  date,
  venue,
  city,
  description,
}: {
  title: string;
  category: string;
  date: string;
  venue: string;
  city: string;
  description: string | null;
}) {
  return (
    <Dialog
      title={title}
      trigger={
        <button
          type="button"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white transition hover:bg-white/[.08] focus-visible:outline-2 focus-visible:outline-[#f15a60]"
        >
          Event details
        </button>
      }
    >
      <p className="text-xs font-semibold tracking-wide text-[#ff7a7e] uppercase">
        {category.replaceAll("_", " ")}
      </p>
      <p className="mt-3 text-sm leading-6 text-white/65">
        {description || "More event information will be available soon."}
      </p>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/55">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-3.5" /> {date}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin aria-hidden="true" className="size-3.5" /> {venue}, {city}
        </span>
      </div>
    </Dialog>
  );
}
