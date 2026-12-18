import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Internal packages are TypeScript source, so Next must transpile them.
  transpilePackages: ["@flux/domain", "@flux/config"],
};

export default nextConfig;
