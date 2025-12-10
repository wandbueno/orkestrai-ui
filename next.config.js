const nextConfig = {
  reactStrictMode: false, // changed this to false
  // Habilitar output standalone para Docker
  output: 'standalone',
  // Allow cross-origin requests from IP addresses in development
  allowedDevOrigins: [
    '192.168.1.6:3000',
    'localhost:3000',
    '127.0.0.1:3000',
  ],
  images: {
    // domains is deprecated in Next.js 16, using remotePatterns instead
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ibb.co',
      },
      {
        protocol: 'https',
        hostname: 'scontent.fotp8-1.fna.fbcdn.net',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/a/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        port: '',
        pathname: '**',
      },
    ],
  },
};

module.exports = nextConfig;
