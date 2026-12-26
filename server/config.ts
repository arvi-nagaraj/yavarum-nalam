// The only server file that reads settings. It names a missing setting, but never shows a value.

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

/** For the demo, people start without an account and Google is hidden. Otherwise they use Google. */
export function isDemoSignIn() {
  return process.env.SIGN_IN_MODE === "demo";
}

/** Unless real mode is on, the app talks to the stand-in started by `npm run fake:sarvam`. */
export function getSarvamConnection() {
  const isReal = process.env.SARVAM_MODE === "real";

  // The live app must never fall back to the stand-in without saying why.
  if (isProduction() && !isReal) {
    throw new Error("Missing setting: SARVAM_MODE");
  }

  return isReal
    ? { url: "https://api.sarvam.ai", apiKey: readSetting("SARVAM_API_KEY") }
    : { url: "http://127.0.0.1:3101", apiKey: "no-key" };
}

/** Both values are public. The secret key is never read here. */
export function getSupabaseConnection() {
  return {
    url: readSetting("NEXT_PUBLIC_SUPABASE_URL"),
    publishableKey: readSetting("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  };
}

function readSetting(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing setting: ${name}`);
  }

  return value;
}
