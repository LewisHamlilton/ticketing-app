import { Suspense } from "react";
import { AuditoriumGallery } from "@/features/auditorium/components/auditorium-lab";

function presetForFormat(format?: string) {
  const tag = format?.toUpperCase().replace(/[^A-Z0-9]/g, "") ?? "";
  if (tag.includes("MX4D")) return "mx4d";
  if (/4DX|^4D$/.test(tag)) return "motion";
  if (tag.includes("SCREENX")) return "panoramic";
  if (tag.includes("IMAX") && tag.includes("LASER")) return "laser";
  if (tag.includes("IMAX") || tag.includes("INFINITYVISION")) return "large";
  if (tag.includes("DOLBYCINEMA")) return "dolby";
  if (/GOLDCLASS|VIP|GEMINI/.test(tag)) return "vip";
  if (tag.includes("RECLINER")) return "recliner";
  return "standard";
}

async function PreviewContent({
  searchParams,
}: PageProps<"/auditorium/preview">) {
  const query = await searchParams;
  const format =
    typeof query.format === "string" ? query.format.slice(0, 80) : undefined;
  const movie =
    typeof query.movie === "string" ? query.movie.slice(0, 200) : undefined;
  const theatre =
    typeof query.theatre === "string" ? query.theatre.slice(0, 150) : undefined;
  const preset = presetForFormat(format);
  return (
    <main className="mx-auto max-w-6xl px-5 py-12 text-white">
      <h1 className="text-3xl font-semibold">Auditorium simulation</h1>
      {movie && <p className="mt-2 text-lg">{movie}</p>}
      <p className="mt-2 text-sm text-white/75">
        {[theatre, format || "Format unspecified"].filter(Boolean).join(" · ")}
      </p>
      <p className="my-4 text-sm text-white/75">
        Explore a sample layout and try selecting seats in 2D or 3D. Seat
        choices are for preview only. Check the cinema source for actual seats
        and booking.
      </p>
      {preset === "standard" && (
        <p className="mb-4 text-sm text-white/75">
          This screening uses the standard layout for the simulation.
        </p>
      )}
      <AuditoriumGallery key={preset} initialPreset={preset} />
    </main>
  );
}

export default function PreviewPage(props: PageProps<"/auditorium/preview">) {
  return (
    <Suspense fallback={<p role="status">Loading auditorium preview…</p>}>
      <PreviewContent {...props} />
    </Suspense>
  );
}
