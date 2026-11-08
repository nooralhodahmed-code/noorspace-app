import type { Metadata } from "next";
import { after } from "next/server";
import { Roboto } from "next/font/google";
import PresenceHeartbeat from "@/components/skool/PresenceHeartbeat";
import CookieConsent from "@/components/skool/CookieConsent";
import ReferralClaim from "@/components/skool/ReferralClaim";
import { drainNotificationEmails } from "@/lib/email-queue";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "noOrSpace: Discover Communities or Create Your Own",
  description:
    "Discover communities or create your own. Build your community, courses, and events in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  after(() => drainNotificationEmails());

  return (
    <html lang="en" dir="ltr" className={roboto.variable}>
      <body className="min-h-screen bg-ink text-fg">
        <PresenceHeartbeat />
        <ReferralClaim />
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
