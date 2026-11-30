import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Showing Day Planner — GTA Weather & Open House Scheduler",
  description:
    "Plan Greater Toronto Area property showings and open houses with 7-day weather scores and team scheduling.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakarta.className}>
      <body className="min-h-screen bg-slate-100/80 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
