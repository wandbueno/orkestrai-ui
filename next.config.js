const nextConfig = {
  reactStrictMode: false,

  // Disable Next.js Telemetry
  telemetry: false,

  // Habilitar output standalone para Docker
  output: 'standalone',

  allowedDevOrigins: [
    '192.168.1.6:3000',
    'localhost:3000',
    '127.0.0.1:3000',
  ],

  images: {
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
