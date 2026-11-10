import type { Metadata } from "next";
import { after } from "next/server";
import { Roboto } from "next/font/google";
import PresenceHeartbeat from "@/components/skool/PresenceHeartbeat";
import CookieConsent from "@/components/skool/CookieConsent";
import ReferralClaim from "@/components/skool/ReferralClaim";
import { LocaleProvider } from "@/components/skool/LocaleProvider";
import { dirFor } from "@/lib/i18n";
import { getLocale } from "@/lib/locale-server";
import { drainNotificationEmails } from "@/lib/email-queue";
import "./globals.css";
import "./theme-light.css";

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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  after(() => drainNotificationEmails());
  const locale = await getLocale();

  return (
    <html lang={locale} dir={dirFor(locale)} className={roboto.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-ink text-fg">
        <script
          // Applies the saved theme before first paint so there is no flash. Light is the default;
          // dark is opt-in from the user menu.
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('noorspace.theme')!=='dark'){document.documentElement.dataset.theme='light'}}catch(e){document.documentElement.dataset.theme='light'}",
          }}
        />
        <LocaleProvider initialLocale={locale}>
          <PresenceHeartbeat />
          <ReferralClaim />
          {children}
          <CookieConsent />
        </LocaleProvider>
      </body>
    </html>
  );
}
