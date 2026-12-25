// The languages a person can choose. The first is chosen until they pick another.

import { z } from "zod";

export const LANGUAGES = ["ta", "kn", "hi", "en"] as const;
export const languageSchema = z.enum(LANGUAGES);
