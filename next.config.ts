import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  output: "standalone",
  allowedDevOrigins: [
    // Allow preview panel cross-origin requests (wildcard subdomains)
    "**.space-z.ai",
  ],
  // Disable Turbopack to reduce memory usage in dev mode
  // (Turbopack can cause OOM crashes in resource-constrained environments)
};

export default nextConfig;
