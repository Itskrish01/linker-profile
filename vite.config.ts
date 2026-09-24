import { vitePlugin as remix } from "@remix-run/dev";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    remix({
      // Static single-page app: no server runtime, deployable to any static host
      // (Netlify, Vercel, Cloudflare Pages…). Data comes from Firebase in the browser.
      ssr: false,
      future: {
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true,
        v3_throwAbortReason: true,
      },
      // Legacy Prisma/uploadthing endpoints from before the Firebase migration.
      // They are unused and safe to delete — remove this list once they're gone.
      ignoredRouteFiles: [
        "**/action.set-theme.ts",
        "**/api.links/**",
        "**/api.uploadthing.ts",
        "**/api.v1.upload-image/**",
      ],
    }),
    tsconfigPaths(),
  ],
  // Pre-bundle Firebase so lazily imported SDK chunks share one app instance in dev.
  optimizeDeps: {
    include: [
      "firebase/app",
      "firebase/auth",
      "firebase/firestore",
      "firebase/storage",
      "firebase/analytics",
      "browser-image-compression",
      "qrcode",
    ],
  },
});
