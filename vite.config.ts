// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    client: { entry: "client" },
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      outDir: ".output/public",
      includeAssets: [
        "favicon.ico",
        "apple-touch-icon.png",
        "pwa-64x64.png",
        "pwa-192x192.png",
        "pwa-512x512.png",
        "pwa-maskable-512x512.png",
        "pwa-logo-512x512.png",
      ],
      manifest: {
        id: "/",
        name: "CivicRewards South Africa",
        short_name: "CivicRewards",
        description:
          "Fix South Africa. Report municipal outages, connect with ward councillors, and earn CivicPoints.",
        theme_color: "#059669",
        background_color: "#FAFAFA",
        display: "standalone",
        orientation: "any",
        start_url: "/",
        scope: "/",
        categories: ["government", "utilities", "social"],
        icons: [
          {
            src: "/pwa-64x64.png",
            sizes: "64x64",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        screenshots: [
          {
            src: "/pwa-logo-512x512.png",
            sizes: "512x512",
            type: "image/png",
            form_factor: "narrow",
            label: "CivicRewards South Africa — Mobile App",
          },
          {
            src: "/og-image.png",
            sizes: "1200x630",
            type: "image/png",
            form_factor: "wide",
            label: "CivicRewards South Africa — Desktop & Tablet",
          },
        ],
        shortcuts: [
          {
            name: "Report a Problem",
            short_name: "Report",
            description: "Log a municipal service outage in your ward",
            url: "/ReportApp",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Councillor Directory",
            short_name: "Councillors",
            description: "Find your ward councillor and community channels",
            url: "/councillor",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "2026 Candidates",
            short_name: "Candidates",
            description: "Browse 2026 local government election candidates",
            url: "/candidates",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" }],
          },
        ],
      },
      workbox: {
        globDirectory: ".output/public",
        globPatterns: ["**/*.{js,css,ico,png,svg,jpg,jpeg,webp,woff,woff2}"],
        navigateFallback: null,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "pages-cache",
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "gstatic-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
    {
      name: "civicrewards-dev-sw-cleanup",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const urlPath = (req.url ?? "").split("?", 1)[0];
          if (urlPath === "/manifest.webmanifest") {
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
            res.end(
              JSON.stringify({
                id: "/",
                name: "CivicRewards South Africa",
                short_name: "CivicRewards",
                description:
                  "Fix South Africa. Report municipal outages, connect with ward councillors, and earn CivicPoints.",
                theme_color: "#059669",
                background_color: "#FAFAFA",
                display: "standalone",
                start_url: "/",
                scope: "/",
                icons: [
                  { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
                  { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
                  {
                    src: "/pwa-maskable-512x512.png",
                    sizes: "512x512",
                    type: "image/png",
                    purpose: "maskable",
                  },
                ],
              }),
            );
            return;
          }
          if (urlPath !== "/dev-sw.js" && urlPath !== "/sw.js") {
            return next();
          }
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-store, max-age=0");
          res.end(
            [
              'self.addEventListener("install", () => self.skipWaiting());',
              'self.addEventListener("activate", async () => {',
              "  try {",
              "    const keys = await caches.keys();",
              "    await Promise.all(keys.map((k) => caches.delete(k)));",
              "    await self.registration.unregister();",
              "  } catch {}",
              "});",
            ].join("\n"),
          );
        });
      },
    },
  ],
  vite: {
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      watch: {
        ignored: [
          "**/.output/**",
          "**/dist/**",
          "**/dev-dist/**",
          "**/.wrangler/**",
          "**/.tanstack/**",
        ],
      },
    },
    optimizeDeps: {
      include: [
        "@tanstack/react-router",
        "@tanstack/react-query",
        "@supabase/supabase-js",
        "lucide-react",
        "qrcode",
        "recharts",
        "react-map-gl/mapbox",
        "sonner",
        "zod",
        "clsx",
        "tailwind-merge",
        "class-variance-authority",
        "date-fns",
      ],
    },
  },
});
