import { Suspense } from "react";
import { UserProfile } from "@clerk/nextjs";
import { requireAuth } from "@/server/auth/authorization";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default async function ProfilePage() {
  await requireAuth("/profile");
  return (
    <main className="min-h-screen bg-[#100f10] px-5 py-12 text-white">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-6 text-3xl font-semibold">Account settings</h1>
        <Suspense
          fallback={
            <div
              role="status"
              className="h-[560px] animate-pulse rounded-2xl bg-white/[.04]"
            >
              Loading account settings…
            </div>
          }
        >
          <UserProfile
            routing="path"
            path="/profile"
            appearance={clerkAppearance}
          />
        </Suspense>
      </div>
    </main>
  );
}
