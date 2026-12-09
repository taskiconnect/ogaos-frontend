import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Older links used /careers for the jobs board.
  async redirects() {
    return [
      { source: "/careers", destination: "/recruit", permanent: true },
      { source: "/careers/:path*", destination: "/recruit/:path*", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
      },
    ],
  },
};

export default nextConfig;