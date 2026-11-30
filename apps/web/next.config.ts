import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/**
 * API_ORIGIN (server-only) points at the NestJS API, e.g. https://api.staging.example.
 * The browser always calls same-origin /api/v1/*, so the httpOnly session cookies
 * (CLAUDE.md §3) stay first-party and the API needs no CORS for the web app.
 */
const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:4000";

const config: NextConfig = {
  transpilePackages: ["@pp/shared", "@pp/ui"],
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${apiOrigin}/api/v1/:path*` }];
  },
};

export default withNextIntl(config);
