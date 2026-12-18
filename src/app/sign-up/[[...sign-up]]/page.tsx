import { Suspense } from "react";
import { AuthRoute, AuthRouteFallback } from "@/components/auth/auth-route";

export default function SignUpPage({
  searchParams,
}: PageProps<"/sign-up/[[...sign-up]]">) {
  return (
    <Suspense fallback={<AuthRouteFallback mode="sign-up" />}>
      <AuthRoute mode="sign-up" searchParams={searchParams} />
    </Suspense>
  );
}
