import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        has: [
          {
            type: 'query',
            key: 'XTransformPort',
            value: '3030',
          },
        ],
        destination: 'http://localhost:3030/api/:path*',
      },
    ];
  },
};

export default nextConfig;
