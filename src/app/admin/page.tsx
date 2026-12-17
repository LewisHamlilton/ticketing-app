import { requireAdmin } from "@/server/auth/authorization";

export default async function AdminPage() {
  await requireAdmin("/admin");
  return (
    <main className="min-h-screen px-5 py-16 text-white">
      <h1 className="text-2xl font-semibold">Administration</h1>
      <p className="mt-3 text-white/60">
        Administrative tools will be added in a later phase.
      </p>
    </main>
  );
}
