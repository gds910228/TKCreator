/** @type {import('next').NextConfig} */
const backendOrigin = process.env.BACKEND_ORIGIN || 'http://127.0.0.1:8000'

const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Ark image generation is synchronous and routinely takes longer than the
    // 30s rewrite default; without this the proxy resets the upstream request
    // and the browser sees a 500 for an otherwise successful generation.
    proxyTimeout: 300000,
  },
  images: {
    domains: ['storage.tkcreator.ai', 'supabase.co'],
  },
  env: {
    // Empty by default: the browser talks to the same origin it was served
    // from and Next proxies the API through rewrites below. This keeps the
    // platform preview (iframe on a single public host) working without
    // cross-origin requests or third-party cookies.
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  },
  async rewrites() {
    return [
      { source: '/api/v1/:path*', destination: `${backendOrigin}/api/v1/:path*` },
      { source: '/uploads/:path*', destination: `${backendOrigin}/uploads/:path*` },
      { source: '/downloads/:path*', destination: `${backendOrigin}/downloads/:path*` },
    ]
  },
}

module.exports = nextConfig
