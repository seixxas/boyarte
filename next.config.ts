import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera .next/standalone pra imagem Docker (Dokploy).
  output: "standalone",
  images: {
    remotePatterns: [
      new URL("https://images.unsplash.com/**"),
      new URL("https://images.pexels.com/**"),
    ],
  },
};

export default nextConfig;
