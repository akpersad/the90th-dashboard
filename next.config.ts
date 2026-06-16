import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray package-lock.json in a parent folder makes Next mis-infer the
  // workspace root; pin it to this project directory.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
