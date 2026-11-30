import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@pp/shared", "@pp/ui"],
  poweredByHeader: false,
};

export default config;
