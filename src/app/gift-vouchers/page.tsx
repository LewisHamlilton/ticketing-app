import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAuth } from "@/server/auth/authorization";
import { prisma } from "@/server/db/client";
import { SiteHeader } from "@/components/navigation/site-header";
import { VoucherForm } from "./voucher-form";
async function GiftVouchersContent() {
  await connection();
  await requireAuth("/gift-vouchers");
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
  });
  return (
    <main className="min-h-screen bg-[#100f10] text-white">
      <SiteHeader cities={cities} />
      <section className="mx-auto max-w-4xl px-5 py-12">
        <Link href="/" className="text-xs text-white/50">
          ← Home
        </Link>
        <h1 className="mt-5 text-4xl font-semibold">Gift vouchers</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/55">
          Voucher checkout and redemption are not connected yet. This
          development-only flow creates a test voucher record and does not
          charge or redeem money.
        </p>
        <VoucherForm />
      </section>
    </main>
  );
}

export default function GiftVouchersPage() {
  return (
    <Suspense
      fallback={
        <main
          className="min-h-screen bg-[#100f10] p-10 text-sm text-white/50"
          role="status"
        >
          Loading vouchers…
        </main>
      }
    >
      <GiftVouchersContent />
    </Suspense>
  );
}
