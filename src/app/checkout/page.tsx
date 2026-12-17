import { requireAuth } from "@/server/auth/authorization";

export default async function CheckoutPage() {
  await requireAuth("/checkout");
  return (
    <main className="min-h-screen px-5 py-16 text-white">
      <h1 className="text-2xl font-semibold">Checkout</h1>
      <p className="mt-3 text-white/60">
        Checkout is not available yet. No payment has been taken.
      </p>
    </main>
  );
}
