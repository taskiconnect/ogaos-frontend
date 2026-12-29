import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Older links used /careers for the jobs board.
  async redirects() {
    return [
      { source: "/careers", destination: "/recruit", permanent: true },
      { source: "/careers/:path*", destination: "/recruit/:path*", permanent: true },
    ];
  },
  // Keep private areas out of search results.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];
    return [
      { source: "/admin", headers: noindex },
      { source: "/admin/:path*", headers: noindex },
      { source: "/dashboard/:path*", headers: noindex },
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