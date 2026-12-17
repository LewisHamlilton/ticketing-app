"use client";

import Link from "next/link";
import { Show, UserButton, useUser } from "@clerk/nextjs";
import { UserRound } from "lucide-react";
import { useAuthAvailable } from "@/components/auth/auth-availability";
import { buttonVariants } from "@/components/ui/button";

function ConfiguredControls() {
  const { isLoaded } = useUser();
  if (!isLoaded) {
    return (
      <span
        className="size-9 animate-pulse rounded-full bg-white/10"
        aria-label="Loading account"
      />
    );
  }
  return (
    <>
      <Show when="signed-out">
        <Link
          href="/sign-in"
          className={buttonVariants({
            variant: "outline",
            className:
              "h-9 rounded-full border-white/12 bg-white/[.035] px-3 text-xs text-white hover:bg-white/10",
          })}
        >
          <UserRound aria-hidden="true" className="size-4" />
          <span>Sign in</span>
        </Link>
      </Show>
      <Show when="signed-in">
        <Link
          href="/bookings"
          className="hidden text-xs text-white/70 transition hover:text-white sm:inline"
        >
          My bookings
        </Link>
        <UserButton userProfileMode="navigation" userProfileUrl="/profile" />
      </Show>
    </>
  );
}

export function AuthControls() {
  const enabled = useAuthAvailable();
  if (!enabled) {
    return (
      <Link
        href="/sign-in"
        className={buttonVariants({
          variant: "outline",
          className:
            "h-9 rounded-full border-white/12 bg-white/[.035] px-3 text-xs text-white hover:bg-white/10",
        })}
      >
        <UserRound aria-hidden="true" className="size-4" />
        <span>Sign in</span>
      </Link>
    );
  }
  return <ConfiguredControls />;
}
