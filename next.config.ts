import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [{ source: "/tuner", destination: "/tuner/index.html", permanent: false }];
  },
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
