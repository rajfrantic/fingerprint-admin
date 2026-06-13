/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Backend base URL is read at runtime from a public env var so we can
  // ship the same build to multiple environments.
  env: {
    NEXT_PUBLIC_API_BASE_URL:
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  },
};

export default nextConfig;
