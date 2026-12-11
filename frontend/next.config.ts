import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Lint and type-check run as separate CI steps (npm run lint / npm run typecheck).
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
