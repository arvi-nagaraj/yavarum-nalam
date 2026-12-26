import { SITE_ADDRESS } from "@/shared/site-address";
import type { MetadataRoute } from "next";

/** Only the pages that are useful without a login. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_ADDRESS }, { url: `${SITE_ADDRESS}/emergency` }];
}
