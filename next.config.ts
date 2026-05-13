import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    // Allow preview panel cross-origin requests (wildcard subdomains)
    "**.space-z.ai",
  ],
};

export default nextConfig;
