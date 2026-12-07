import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import RestTimer from "@/components/RestTimer";
import { ActiveWorkoutProvider } from "@/components/ActiveWorkoutProvider";
import ProfileSwitcher from "@/components/ProfileSwitcher";
import { getProfile, PROFILES } from "@/lib/profile";
import Link from "next/link";
import { Dumbbell } from "lucide-react";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gym Tracker - Theo dõi tập luyện",
  description: "Ứng dụng theo dõi buổi tập gym: bài tập, sets, reps, volume, đồng hồ nghỉ",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Gym",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#111b19",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();

  return (
    <html lang="vi" className={`dark ${inter.variable}`}>
      <body className="min-h-dvh font-sans">
        <header className="relative z-10 pt-safe">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-3 pb-4 pt-2 sm:px-6 sm:pb-6">
            <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-bold tracking-tight sm:text-base">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <Dumbbell aria-hidden className="h-5 w-5" />
              </span>
              Gym Tracker
            </Link>
            <ProfileSwitcher active={profile} profiles={PROFILES} />
          </div>
        </header>
        <ActiveWorkoutProvider key={profile} profile={profile}>
          <main className="relative mx-auto w-full max-w-4xl px-3 pb-nav-safe sm:px-6">{children}</main>
          <RestTimer />
          <BottomNav />
        </ActiveWorkoutProvider>
      </body>
    </html>
  );
}
