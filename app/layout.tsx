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
  const supabaseOrigin = (() => {
    try {
      return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
    } catch {
      return "";
    }
  })();

  return (
    <html lang={locale} dir={dirFor(locale)} className={roboto.variable} suppressHydrationWarning>
      <head>
        {/* Avatars and covers are served straight from Supabase storage; opening the connection
            while the HTML is still streaming saves a DNS + TLS round trip on first paint. */}
        <link rel="preconnect" href={supabaseOrigin} crossOrigin="" />
        <link rel="dns-prefetch" href={supabaseOrigin} />
      </head>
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
