import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

export function PromoBanner({
  code,
  percent,
}: {
  code: string;
  percent: number;
}) {
  return (
    <aside className="relative isolate overflow-hidden rounded-2xl border border-[#f15a60]/20 bg-[#211719] px-5 py-6 sm:flex sm:items-center sm:justify-between sm:px-8 sm:py-7">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 -z-10 w-1/2 bg-[radial-gradient(ellipse_at_right,rgba(237,59,67,.25),transparent_70%)]"
      />
      <div>
        <p className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-[#ff787e] uppercase">
          <Sparkles aria-hidden="true" className="size-3.5" />A little something
          extra
        </p>
        <h2 className="mt-2 text-xl font-semibold text-white sm:text-2xl">
          A warmer welcome to movie night.
        </h2>
        <p className="mt-1 text-xs leading-5 text-white/50">
          Seeded demo offer: {percent}% off with{" "}
          <code className="rounded bg-black/30 px-1.5 py-0.5 text-white/80">
            {code}
          </code>
          . Checkout is not available in this preview.
        </p>
      </div>
      <Link
        href="/offers"
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-xs font-semibold text-white transition hover:bg-white/[.08] sm:mt-0"
      >
        Offer details <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </aside>
  );
}
