import type { NextConfig } from "next";
import { HOSTS_IMAGEM_PERMITIDOS } from "./lib/imagens";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: HOSTS_IMAGEM_PERMITIDOS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
  async rewrites() {
    return [
      {
        source: "/storage/:path*",
        destination: `${process.env.BACKEND_URL}/storage/:path*`,
      },
    ];
  },
};

export default nextConfig;
