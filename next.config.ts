import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    /**
     * SSD exFAT + AppleDouble (._*) corrompe o cache do otimizador do Next
     * e o Safari falha ao pintar respostas /_next/image com
     * Content-Disposition: attachment. Servir os arquivos de /public direto.
     */
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 420, 640, 828, 1080, 1200, 1600, 1920, 2048],
    qualities: [75, 78, 80, 82, 86, 88],
    localPatterns: [
      { pathname: "/images/**" },
      { pathname: "/logos/**" },
      { pathname: "/og.jpg" },
      { pathname: "/icon.png" },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
