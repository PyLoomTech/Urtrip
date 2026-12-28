import type { MetadataRoute } from "next";
import { buildAbsoluteUrl } from "@/lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/en/", "/hi/"],
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: buildAbsoluteUrl("/sitemap.xml"),
  };
}
