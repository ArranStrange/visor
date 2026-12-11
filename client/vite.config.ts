// vite.config.ts
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // "prompt", never "autoUpdate". Dial-In Mode is used stood at the
      // camera, mid-sequence; a silent swap would reload the page and
      // change the steps under the user's hands. Offer the update, let
      // them take it when they're done.
      registerType: "prompt",
      // ServiceWorkerUpdatePrompt registers via useRegisterSW so the update offer has
      // somewhere to surface. The injected inline script has no UI.
      injectRegister: null,
      // Icons and friends live in public/ but aren't referenced from any
      // bundled module, so the glob below is what gets them precached.
      includeAssets: [
        "favicon.ico",
        "favicon.svg",
        "favicon-16x16.png",
        "favicon-32x32.png",
        "apple-touch-icon.png",
      ],
      manifest: {
        name: "VISOR",
        short_name: "VISOR",
        description:
          "Film simulation recipes for Fujifilm cameras, with a dial-in guide that works at the camera.",
        display: "standalone",
        start_url: "/",
        scope: "/",
        // Matches the theme canvas (surface.canvas in VISORTheme) so the
        // splash screen and status bar don't flash a different black.
        background_color: "#0A0A0A",
        theme_color: "#0A0A0A",
        orientation: "portrait-primary",
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest}"],
        // The social card and the crawler files are fetched by scrapers and
        // bots over the network; precaching them only costs the user bytes.
        globIgnores: ["**/og-default.png", "**/sitemap.xml", "**/robots.txt"],
        // Client-side routes have no file on disk. Without this, opening
        // /wallet offline 404s and Dial-In Mode is unreachable — which is
        // the entire point of the offline work.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/graphql/],
        // GraphQL is explicitly network-only. A cached POST response would
        // be served site-wide for queries whose variables the cache key
        // ignores, so "offline data" would mean "someone else's loadout".
        // Offline loadouts are handled in offlineLoadouts.ts instead.
        runtimeCaching: [
          {
            urlPattern: /\/graphql(\?|$)/,
            handler: "NetworkOnly",
          },
          // Photos always come from the network; with no signal, the ones
          // the app saved for your loadouts (offlineImages.ts) stand in.
          // Nothing else is cached, so browsing doesn't fill the phone.
          {
            urlPattern: /^https:\/\/res\.cloudinary\.com\//,
            handler: "NetworkOnly",
            options: {
              plugins: [
                {
                  handlerDidError: async ({ request }) =>
                    (await caches.match(request.url, {
                      cacheName: "visor-loadout-images",
                    })) ?? Response.error(),
                },
              ],
            },
          },
          // Inter, so the offline wallet looks like the app.
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        // Push and notification-tap handlers (public/push-sw.js).
        importScripts: ["/push-sw.js"],
      },
      // A service worker in dev means stale modules and a confusing HMR
      // story for no benefit; the build output is what gets verified.
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: true,
    open: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-mui": [
            "@mui/material",
            "@mui/icons-material",
            "@emotion/react",
            "@emotion/styled",
          ],
          "vendor-apollo": ["@apollo/client", "graphql", "graphql-tag"],
          "vendor-animations": ["framer-motion", "react-intersection-observer"],
        },

        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },

    chunkSizeWarningLimit: 600,
  },
});
