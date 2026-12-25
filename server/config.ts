// The only file that reads settings. It names a missing setting, but never shows a value.

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

export function isSarvamReal() {
  return process.env.SARVAM_MODE === "real";
}

export function getSarvamApiKey() {
  return readSetting("SARVAM_API_KEY");
}

function readSetting(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing setting: ${name}`);
  }

  return value;
}
