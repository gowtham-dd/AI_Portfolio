/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Lets verification builds use a separate folder so they never clobber a running `next dev`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // The About page was folded into the story on the home page.
  async redirects() {
    return [{ source: '/about', destination: '/', permanent: true }];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
      },
      {
        protocol: 'https',
        hostname: 'github-readme-stats.vercel.app',
      },
      {
        protocol: 'https',
        hostname: 'github-readme-streak-stats.herokuapp.com',
      }
    ],
  },
};

module.exports = nextConfig;
