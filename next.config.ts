
/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    allowedDevOrigins: [
      '6000-firebase-studio-1779350087691.cluster-wedahaehd5aywvfphtlyiyof4i.cloudworkstations.dev',
      '*.cloudworkstations.dev',
      '*.firebaseapp.com',
      '*.web.app'
    ]
  }
};

module.exports = nextConfig;
