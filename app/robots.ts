import { SITE_ADDRESS } from "@/shared/site-address";
import type { MetadataRoute } from "next";

// Nothing is blocked here. Family pages need a login, and Google must open Welcome and the invite
// pages to see that they ask not to be listed.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_ADDRESS}/sitemap.xml` };
}
