import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the dev server to serve HMR/dev resources to the sandbox preview host
  // (https://{port}-{id}.e2b.app) and to local testing browsers.
  allowedDevOrigins: ["localhost", "127.0.0.1", "*.e2b.app"],
  // Hide the dev-tools overlay ("Issues" panel) — it only adds noise to the
  // sandbox preview and is not needed to inspect this app.
  devIndicators: false,
};

export default nextConfig;
