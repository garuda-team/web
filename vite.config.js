import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" makes the site work at any address, including
// https://<your-user>.github.io/<your-repo>/ on GitHub Pages.
// SEC-038: GitHub Pages cannot set headers, so the CSP goes in a meta tag. Only in build: Vite dev injects
// inline scripts and an HMR websocket. style-src-attr allows 'unsafe-inline' only for style="" attributes
// (React style props, recharts); <style> elements and external styles stay 'self'. No frame-ancestors (ignored in meta).
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
].join("; ");
const cspPlugin = {
  name: "garuda-csp",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
  ],
};

export default defineConfig({
  plugins: [react(), cspPlugin],
  base: "./",
  // Lazy chunks (3D model, charts) import these; pre-bundling them up front stops the dev server from
  // re-optimizing and fully reloading the page the first time Hardware or Stats opens (BUG-149).
  optimizeDeps: {
    include: [
      "three",
      "three/examples/jsm/loaders/GLTFLoader.js",
      "three/examples/jsm/controls/OrbitControls.js",
      "three/examples/jsm/environments/RoomEnvironment.js",
      "recharts",
    ],
  },
  build: {
    // The three chunk (~663 kB, ~168 kB gzip) is only loaded lazily by the Hardware page,
    // so it is not part of the initial load and the default 500 kB warning does not apply.
    chunkSizeWarningLimit: 700,
    // font-src is 'self' (no data:), so fonts must always be emitted as files; returning undefined
    // keeps Vite's default 4 KiB inline limit for every other asset.
    assetsInlineLimit: (filePath) => (/\.(woff2?|ttf|otf)$/i.test(filePath) ? false : undefined),
    rollupOptions: {
      output: {
        // three and recharts are only reached through lazy pages (HardwareModel, StatsChart),
        // so giving them their own chunks keeps them out of index and lets them cache separately.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) return "three";
          // Without this, Rollup folds React into the recharts chunk and index loads recharts eagerly.
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          // recharts 3 has no recharts-scale/react-smooth; its other deps (redux toolkit, react-redux,
          // react-is, use-sync-external-store...) are pulled into this chunk by Rollup because only
          // recharts imports them. If index ever imports one of them, assign it to "react" instead,
          // or index would start loading this chunk eagerly.
          if (/[\\/]node_modules[\\/](recharts|victory-vendor|d3-[^\\/]+)[\\/]/.test(id)) return "recharts";
          return undefined;
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
  },
  preview: {
    host: "127.0.0.1",
  },
});
