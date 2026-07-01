/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003',
    NEXT_PUBLIC_NEURO_ID_URL: process.env.NEXT_PUBLIC_NEURO_ID_URL || 'http://localhost:6000',
  },
};

module.exports = nextConfig;
