import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { getCheckoutPageData } from "@/server/services/checkout";
import { CheckoutWizard } from "@/features/booking/components/checkout-wizard";

async function CheckoutContent({ searchParams }: PageProps<"/checkout">) {
  await connection();
  const user = await requireAuth("/checkout");
  const params = await searchParams;
  const holdId = typeof params.holdId === "string" ? params.holdId : "";
  const data = holdId ? await getCheckoutPageData(holdId, user.id) : null;
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <header className="border-b border-white/[.08]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="text-sm font-bold tracking-[.15em] text-white"
          >
            CINEVIEW <span className="text-[#ed3b43]">3D</span>
          </Link>
          <Link
            href="/booking"
            className="text-sm text-white/55 hover:text-white"
          >
            Back to seats
          </Link>
        </div>
      </header>
      {data ? (
        <CheckoutWizard data={data} />
      ) : (
        <section className="mx-auto max-w-2xl px-5 py-20 sm:px-8">
          <h1 className="text-3xl font-semibold">Checkout unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-white/55">
            This seat hold is missing or has expired. Choose seats again to
            start a new checkout.
          </p>
          <Link
            href="/movies"
            className="mt-6 inline-flex rounded-full bg-[#ed3b43] px-5 py-3 text-sm font-semibold"
          >
            Browse showtimes
          </Link>
        </section>
      )}
    </main>
  );
}

export default function CheckoutPage(props: PageProps<"/checkout">) {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-8 text-sm text-white/55"
          role="status"
        >
          Loading checkout…
        </main>
      }
    >
      <CheckoutContent {...props} />
    </Suspense>
  );
}
