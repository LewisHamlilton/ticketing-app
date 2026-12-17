import { AuthPage } from "@/components/auth/auth-page";
import { safeReturnTo } from "@/features/auth/lib/redirect";

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in/[[...sign-in]]">) {
  const params = await searchParams;
  const redirectUrl = Array.isArray(params.redirect_url)
    ? params.redirect_url[0]
    : params.redirect_url;
  return <AuthPage mode="sign-in" returnTo={safeReturnTo(redirectUrl)} />;
}
