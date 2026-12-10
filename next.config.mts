import type { NextConfig } from "next";

const SESSION_COOKIE_NAME = "session_token_ailene_lms";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "yt3.googleusercontent.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "img.youtube.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "*.fbcdn.net",
        port: "",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
      },
      {
        protocol: "https",
        hostname: "cdn.sevenpreneur.com",
        port: "",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:all*",
        has: [
          {
            type: "header",
            key: "host",
            value:
              "(lms.ailene.id|(lms.)?example.com|ailene-lms(-[^.]+).vercel.app).*",
          },
        ],
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/auth/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/reset-password/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/demo-day/penilaian",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/lms/demo-day/penilaian",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/api/demo-day/evaluations",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/lms/api/demo-day/evaluations",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  async redirects() {
    return [
      // Login, password recovery, guides, Demo Day event pages and auth callbacks are public.
      {
        source:
          "/:path((?!demo-day(?:/undian)?/?$|docs(?:/|$)|auth/(?:login|forget-password)(?:/|$)|reset-password(?:/|$)|api/auth/(?:callback/google|login/password|forget-password|reset-password)(?:/|$)|api/demo-day/evaluations(?:/|$)|_next/static|_next/image|favicon\\.ico|.*\\..*).*)",
        has: [
          {
            type: "header",
            key: "host",
            value:
              "(lms.ailene.id|(lms.)?example.com|ailene-lms(-[^.]+).vercel.app).*",
          },
        ],
        missing: [{ type: "cookie", key: SESSION_COOKIE_NAME }],
        destination: "/auth/login?redirectTo=/:path",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/(gateway|lms)",
          destination: "/_not-found/page",
        },
      ],
      afterFiles: [
        // Apex domain + lms subdomain → the app (served from the lms group).
        {
          source: "/:path*",
          has: [
            {
              type: "header",
              key: "host",
              value: "(lms.ailene.id|(lms.)?example.com).*",
            },
          ],
          destination: "/lms/:path*",
        },
        // Vercel preview deployments → the app.
        {
          source: "/:path*",
          has: [
            {
              type: "header",
              key: "host",
              value: "ailene-lms(-[^.]+).vercel.app.*",
            },
          ],
          destination: "/lms/:path*",
        },
        // Gateway subdomain — currently empty pending ailene-lms-backend endpoints.
        {
          source: "/:path*",
          has: [
            {
              type: "header",
              key: "host",
              value: "(gateway.ailene.id|gateway.example.com).*",
            },
          ],
          destination: "/gateway/:path*",
        },
      ],
    };
  },
  allowedDevOrigins: ["www.example.com", "*.example.com"],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "ailene.id",
        "*.ailene.id",
        "example.com",
        "*.example.com",
      ],
    },
  },
};

export default nextConfig;
