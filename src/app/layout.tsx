import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CineView 3D | Choose your view",
    template: "%s | CineView 3D",
  },
  description:
    "Explore the cinema experience from every seat. CineView 3D is building a more considered way to book movie tickets.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
