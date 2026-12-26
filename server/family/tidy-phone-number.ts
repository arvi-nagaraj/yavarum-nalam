/** Gives "+919840012345" for "98400 12345". Null if it can't be a phone number. */
export function tidyPhoneNumber(typed: string) {
  const compact = typed.replace(/[\s().-]/g, "");
  // Indian numbers are often typed without the country code, or with a 0 in front.
  const withCountry = /^0?[6-9]\d{9}$/.test(compact) ? `+91${compact.slice(-10)}` : compact;

  return /^\+[1-9]\d{7,14}$/.test(withCountry) ? withCountry : null;
}
