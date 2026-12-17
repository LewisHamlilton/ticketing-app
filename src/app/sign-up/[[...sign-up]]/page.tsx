import { AuthPage } from "@/components/auth/auth-page";
import { safeReturnTo } from "@/features/auth/lib/redirect";

export default async function SignUpPage({
  searchParams,
}: PageProps<"/sign-up/[[...sign-up]]">) {
  const params = await searchParams;
  const redirectUrl = Array.isArray(params.redirect_url)
    ? params.redirect_url[0]
    : params.redirect_url;
  return <AuthPage mode="sign-up" returnTo={safeReturnTo(redirectUrl)} />;
}
