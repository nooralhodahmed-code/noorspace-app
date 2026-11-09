/**
 * Minimal i18n scaffold.
 *
 * The dictionary covers the app chrome (header, menus, navigation) today; new
 * keys can be added as pages get translated. Server components read the locale
 * from the `noorspace.locale` cookie (lib/locale-server.ts), client components
 * read it from LocaleProvider.
 */

export type Locale = "en" | "ar";

export const LOCALE_COOKIE = "noorspace.locale";

export const LOCALES: ReadonlyArray<{ code: Locale; label: string; native: string }> = [
  { code: "en", label: "English", native: "English" },
  { code: "ar", label: "Arabic", native: "العربية" },
];

export const DEFAULT_LOCALE: Locale = "en";

const en: Record<string, string> = {
  "nav.community": "Community",
  "nav.classroom": "Classroom",
  "nav.calendar": "Calendar",
  "nav.members": "Members",
  "nav.map": "Map",
  "nav.leaderboards": "Leaderboards",
  "nav.about": "About",

  "header.chats": "Open chats",
  "header.notifications": "Notifications",
  "header.search": "Search",
  "header.searchAnything": "Search for anything",

  "menu.feed": "Global feed",
  "menu.discover": "Discover communities",
  "menu.create": "Create a community",
  "menu.profile": "Profile",
  "menu.settings": "Settings",
  "menu.affiliates": "Affiliates",
  "menu.language": "Language",
  "menu.help": "Help center",
  "menu.logout": "Log out",
  "menu.lightMode": "Light mode",
  "menu.darkMode": "Dark mode",
  "menu.member": "Member",

  "auth.login": "Log In",
  "auth.signup": "Sign Up",
};

const ar: Record<string, string> = {
  "nav.community": "المجتمع",
  "nav.classroom": "الفصول",
  "nav.calendar": "التقويم",
  "nav.members": "الأعضاء",
  "nav.map": "الخريطة",
  "nav.leaderboards": "لوحة الصدارة",
  "nav.about": "حول",

  "header.chats": "فتح الدردشة",
  "header.notifications": "الإشعارات",
  "header.search": "بحث",
  "header.searchAnything": "ابحث عن أي شيء",

  "menu.feed": "المنشورات العامة",
  "menu.discover": "اكتشف المجتمعات",
  "menu.create": "أنشئ مجتمعًا",
  "menu.profile": "الملف الشخصي",
  "menu.settings": "الإعدادات",
  "menu.affiliates": "العمولات",
  "menu.language": "اللغة",
  "menu.help": "مركز المساعدة",
  "menu.logout": "تسجيل الخروج",
  "menu.lightMode": "الوضع الفاتح",
  "menu.darkMode": "الوضع الداكن",
  "menu.member": "عضو",

  "auth.login": "تسجيل الدخول",
  "auth.signup": "إنشاء حساب",
};

export const DICTIONARIES: Record<Locale, Record<string, string>> = { en, ar };

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

export function dirFor(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

export function translate(locale: Locale, key: string) {
  return DICTIONARIES[locale][key] ?? DICTIONARIES[DEFAULT_LOCALE][key] ?? key;
}
