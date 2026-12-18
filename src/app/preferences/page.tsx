import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuditoriumFormat } from "@/generated/prisma/client";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { savePreferencesAction } from "@/app/preferences/actions";

async function PreferencesContent({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const user = await requireAuth("/preferences");
  const [preference, cities, genres] = await Promise.all([
    prisma.userPreference.findUnique({
      where: { userId: user.id },
      include: { genres: { select: { genreId: true } } },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const formats = Object.values(AuditoriumFormat);
  const chosenGenres = new Set(
    preference?.genres.map((item) => item.genreId) ?? [],
  );
  const chosenFormats = new Set(preference?.preferredFormats ?? []);
  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-14 text-white sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link href="/bookings" className="text-xs text-white/45">
          ← My dashboard
        </Link>
        <h1 className="mt-5 text-4xl font-semibold">Your preferences</h1>
        <p className="mt-2 text-sm text-white/50">
          Choose defaults to tailor movie discovery. These preferences do not
          change your account security settings.
        </p>
        {params.saved === "1" && (
          <p
            className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-3 text-sm text-emerald-100"
            role="status"
          >
            Your preferences have been saved.
          </p>
        )}
        <form
          action={savePreferencesAction}
          className="mt-8 space-y-8 rounded-3xl border border-white/10 bg-[#171516] p-6 sm:p-8"
        >
          <label className="block text-sm font-medium">
            Preferred city
            <select
              name="preferredCityId"
              defaultValue={preference?.preferredCityId ?? ""}
              className="mt-2 block w-full rounded-xl border border-white/15 bg-[#100f10] px-4 py-3"
            >
              <option value="">No preferred city</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-medium">Projection formats</legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {formats.map((format) => (
                <label
                  key={format}
                  className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-xs"
                >
                  <input
                    type="checkbox"
                    name="preferredFormats"
                    value={format}
                    defaultChecked={chosenFormats.has(format)}
                  />
                  {format.replaceAll("_", " ")}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-medium">Favourite genres</legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {genres.map((genre) => (
                <label
                  key={genre.id}
                  className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-xs"
                >
                  <input
                    type="checkbox"
                    name="genreIds"
                    value={genre.id}
                    defaultChecked={chosenGenres.has(genre.id)}
                  />
                  {genre.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="emailUpdates"
              defaultChecked={preference?.emailUpdates ?? true}
            />
            Email me account and booking updates
          </label>
          <button
            className="rounded-full bg-[#ed3b43] px-6 py-3 text-sm font-semibold"
            type="submit"
          >
            Save preferences
          </button>
        </form>
      </div>
    </main>
  );
}
export default function PreferencesPage({
  searchParams,
}: PageProps<"/preferences">) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen p-8 text-sm text-white/55" role="status">
          Loading preferences…
        </main>
      }
    >
      <PreferencesContent searchParams={searchParams} />
    </Suspense>
  );
}
