import Link from "next/link";
import { notFound } from "next/navigation";
import { AuditoriumLab } from "@/features/auditorium/components/auditorium-lab";

export default function AuditoriumLabPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="mx-auto max-w-6xl p-5 text-white">
      <h1 className="mb-2 text-3xl">3D auditorium lab</h1>
      <p className="mb-4">
        Synthetic layouts for development. Seat selections here are for testing.
      </p>
      <Link
        className="mb-4 inline-block underline"
        href="/dev/auditorium/presets"
      >
        Browse cinema format presets
      </Link>
      <AuditoriumLab />
    </main>
  );
}
