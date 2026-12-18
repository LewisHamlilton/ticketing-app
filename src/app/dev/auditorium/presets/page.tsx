import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditoriumGallery } from "@/features/auditorium/components/auditorium-lab";

export default function AuditoriumPresetsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="mx-auto max-w-6xl p-5 text-white">
      <Link href="/dev/auditorium" className="text-sm underline">
        Back to auditorium lab
      </Link>
      <h1 className="my-2 text-3xl">Cinema format gallery</h1>
      <p className="mb-4 text-white/75">
        Illustrative demo layouts. Brand names identify the inspiration for each
        style. Actual venues may differ.
      </p>
      <AuditoriumGallery />
    </main>
  );
}
