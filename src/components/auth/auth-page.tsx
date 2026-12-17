"use client";

import Link from "next/link";
import { SignIn, SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { useAuthAvailable } from "@/components/auth/auth-availability";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export function AuthPage({
  mode,
  returnTo,
}: {
  mode: "sign-in" | "sign-up";
  returnTo: string;
}) {
  const enabled = useAuthAvailable();
  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(237,59,67,.20),transparent_45%),#100f10] px-5 py-12 text-white">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#171516]/95 p-7 shadow-2xl sm:p-9">
        <Link
          href="/"
          className="text-xs font-bold tracking-[.16em] text-white/65 uppercase"
        >
          CineView <span className="text-[#f15a60]">3D</span>
        </Link>
        <h1 className="mt-6 text-2xl font-semibold">
          {mode === "sign-in" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 mb-6 text-sm leading-6 text-white/55">
          Sign in to keep your plans and bookings together.
        </p>
        {!enabled ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200/20 bg-amber-200/[.06] p-4 text-sm leading-6 text-amber-100/80"
          >
            Authentication is not configured on this installation. Add fresh
            Clerk development keys to the ignored <code>.env.local</code> file
            and restart the server. No account session is created in demo mode.
          </div>
        ) : (
          <Suspense
            fallback={
              <div
                role="status"
                className="h-80 animate-pulse rounded-2xl bg-white/[.04]"
              >
                Loading secure sign in…
              </div>
            }
          >
            {mode === "sign-in" ? (
              <SignIn
                routing="path"
                path="/sign-in"
                signUpUrl={`/sign-up?redirect_url=${encodeURIComponent(returnTo)}`}
                forceRedirectUrl={returnTo}
                appearance={clerkAppearance}
              />
            ) : (
              <SignUp
                routing="path"
                path="/sign-up"
                signInUrl={`/sign-in?redirect_url=${encodeURIComponent(returnTo)}`}
                forceRedirectUrl={returnTo}
                appearance={clerkAppearance}
              />
            )}
          </Suspense>
        )}
        {!enabled && (
          <p className="mt-5 text-center text-xs text-white/45">
            Return to{" "}
            <Link className="underline underline-offset-4" href="/">
              CineView
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
