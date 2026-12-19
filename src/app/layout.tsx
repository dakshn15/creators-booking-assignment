import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/figtree";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/urbanist";
import "./globals.css";

export const metadata: Metadata = {
  title: "Creators.app — Login & Bookings",
  description: "Full-stack creator onboarding, availability, pricing, and booking assignment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
