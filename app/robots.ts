import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const staging = process.env.DEPLOYMENT_ENV === "staging" || process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "staging";
  return staging
    ? { rules: { userAgent: "*", disallow: "/" } }
    : { rules: { userAgent: "*", allow: "/" } };
}
