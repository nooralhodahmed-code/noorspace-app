import { getCountries } from "libphonenumber-js";

/* The country list is not hand-written: the ISO 3166-1 alpha-2 codes come from libphonenumber-js
   (the maintained phone-number dataset we already depend on) and the display names come from the
   platform's CLDR data through Intl.DisplayNames. Sorting is alphabetical on the displayed name, so
   the picker always shows one canonical, global list. */

export type AlphaCountry = { code: string; name: string };

let displayNames: Intl.DisplayNames | null = null;

function nameOf(code: string) {
  try {
    if (!displayNames) displayNames = new Intl.DisplayNames(["en"], { type: "region" });
    return displayNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export const ALPHA_COUNTRIES: AlphaCountry[] = getCountries()
  .map((code) => ({ code, name: nameOf(code) }))
  .filter((country) => country.name !== country.code)
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

export function alphaCountryName(code: string) {
  return ALPHA_COUNTRIES.find((country) => country.code === code)?.name ?? code;
}
