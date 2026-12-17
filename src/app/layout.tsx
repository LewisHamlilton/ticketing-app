import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { AuthAvailabilityProvider } from "@/components/auth/auth-availability";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CineView 3D | Find your next night out",
    template: "%s | CineView 3D",
  },
  description:
    "Discover movies and live events. Explore original demo artwork and cinema formats with CineView 3D.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const clerkEnabled = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() &&
    process.env.CLERK_SECRET_KEY?.trim(),
  );
  const content = (
    <AuthAvailabilityProvider enabled={clerkEnabled}>
      {children}
    </AuthAvailabilityProvider>
  );
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen antialiased">
        {clerkEnabled ? <ClerkProvider>{content}</ClerkProvider> : content}
      </body>
    </html>
  );
}
