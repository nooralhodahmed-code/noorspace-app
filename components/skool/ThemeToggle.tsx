"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "./LocaleProvider";

const THEME_KEY = "noorspace.theme";

/** Light/dark switch. The chosen theme is applied before paint by app/layout.tsx. */
export default function ThemeToggle() {
  const { t } = useLocale();
  const [light, setLight] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setLight(document.documentElement.dataset.theme === "light");
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const toggle = () => {
    const next = !light;
    setLight(next);
    if (next) document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem(THEME_KEY, next ? "light" : "dark");
    } catch {
      // storage can be unavailable; the theme still applies for this session
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={light}
      className="mt-1 flex h-[45px] w-full items-center gap-2 px-[15px] text-left text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
    >
      {light ? <Moon size={16} /> : <Sun size={16} />}
      {light ? t("menu.darkMode") : t("menu.lightMode")}
      <span
        className={`ml-auto flex h-5 w-9 shrink-0 items-center rounded-full px-0.5 transition-colors ${
          light ? "bg-[#f5d97b]" : "bg-[#3a3a3a]"
        }`}
        aria-hidden="true"
      >
        <span
          className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${light ? "translate-x-4" : ""}`}
        />
      </span>
    </button>
  );
}
