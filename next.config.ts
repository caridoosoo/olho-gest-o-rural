import type { NextConfig } from 'next';

// CSP hardening (Milestone 1 — SEC-02/SEC-04):
// - `unsafe-inline` (script/style) KEPT: required by Next.js hydration inline
//   scripts (no nonce infra in this milestone) and Tailwind/Google Fonts.
//   Removal requires nonce/hash infra — tracked for a future milestone.
// - `unsafe-eval` REMOVED: no `eval(`/`new Function` found in app/ or lib/.
// - `api.openai.com` + `api.mercadopago.com` REMOVED from browser connect-src:
//   both are SERVER-SIDE only (Route Handlers / Server Actions). No client
//   fetch to either host exists in the codebase.
const cspHeader = `
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  frame-ancestors 'none';
  form-action 'self';
  script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com data:;
  img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co https://*.tile.openstreetmap.org https://server.arcgisonline.com;
  connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com;
  manifest-src 'self';
  worker-src 'self' blob:;
  upgrade-insecure-requests;
`
  .replace(/\s{2,}/g, ' ')
  .trim();

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: cspHeader,
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'geolocation=(self), camera=(), microphone=(), payment=(self), usb=()',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-origin',
  },
  {
    key: 'X-Permitted-Cross-Domain-Policies',
    value: 'none',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'zncniqqaneltlerbgxxj.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      // Área autenticada/privada nunca indexa; a landing (/) é indexável.
      ...[
        '/dashboard/:path*',
        '/inicio/:path*',
        '/fazenda/:path*',
        '/movimentacoes/:path*',
        '/mais/:path*',
        '/login',
        '/cadastro',
        '/recuperar-senha',
        '/redefinir-senha',
        '/api/:path*',
      ].map((source) => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ];
  },
};

export default nextConfig;
