import { Suspense } from "react";
import { AuthRoute, AuthRouteFallback } from "@/components/auth/auth-route";

export default function SignInPage({
  searchParams,
}: PageProps<"/sign-in/[[...sign-in]]">) {
  return (
    <Suspense fallback={<AuthRouteFallback mode="sign-in" />}>
      <AuthRoute mode="sign-in" searchParams={searchParams} />
    </Suspense>
  );
}
