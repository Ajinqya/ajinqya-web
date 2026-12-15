import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
