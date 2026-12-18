import { AuthPage } from "@/components/auth/auth-page";
import { safeReturnTo } from "@/features/auth/lib/redirect";

type AuthRouteProps = {
  mode: "sign-in" | "sign-up";
  searchParams: Promise<{ redirect_url?: string | string[] }>;
};

export async function AuthRoute({ mode, searchParams }: AuthRouteProps) {
  const params = await searchParams;
  const redirectUrl = Array.isArray(params.redirect_url)
    ? params.redirect_url[0]
    : params.redirect_url;

  return <AuthPage mode={mode} returnTo={safeReturnTo(redirectUrl)} />;
}

export function AuthRouteFallback({ mode }: { mode: "sign-in" | "sign-up" }) {
  const label = mode === "sign-in" ? "sign in" : "sign up";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#100f10] px-5 py-12 text-white">
      <div
        role="status"
        className="rounded-2xl border border-white/10 bg-white/[.04] px-6 py-5 text-sm text-white/65"
      >
        Preparing secure {label}…
      </div>
    </main>
  );
}
