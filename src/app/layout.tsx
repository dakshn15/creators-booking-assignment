import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Creators.app — Login & Bookings",
  description: "Interactive frontend assignment demo for creator login and bookings.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={geist.variable}><body>{children}</body></html>;
}

