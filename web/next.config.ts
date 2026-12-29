import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // The shared content package is TypeScript source — Next must compile it.
  transpilePackages: ["@f7/content"],
  // Monorepo: trace files from the repo root, not just web/
  outputFileTracingRoot: path.join(__dirname, ".."),
  // The app's browser version (mobile/scripts/export-web.mjs → web/public/app). Real
  // files are served first; every other /app address opens the app itself.
  async rewrites() {
    return { beforeFiles: [], afterFiles: [{ source: "/app", destination: "/app/index.html" }, { source: "/app/:path*", destination: "/app/index.html" }], fallback: [] };
  },
  // What visitors' phones may keep. The app's own files carry a code in their
  // name that changes with the content, so they can be kept for a year; photos
  // keep their names, so a day, then checked quietly in the background.
  async headers() {
    const keep = (source: string, value: string) => ({ source, headers: [{ key: "Cache-Control", value }] });
    const forever = "public, max-age=31536000, immutable";
    const day = "public, max-age=86400, stale-while-revalidate=2592000";
    return [
      keep("/app/_expo/static/:path*", forever),
      keep("/app/assets/:path*", forever),
      keep("/app/:file(zxing_reader.wasm|icon-192.png|icon-512.png)", day),
      ...["ed", "brand", "photos", "classes", "gym", "hero", "models", "story", "video"].map((d) => keep(`/${d}/:path*`, day)),
    ];
  },
  images: {
    // Serve the photos as they are (they're already web-sized JPGs). On-the-fly
    // AVIF/WebP conversion with sharp pushed the 512 MB Render instance to ~900 MB
    // and crashed it. Blur placeholders and lazy loading still work.
    unoptimized: true,
  },
};

export default nextConfig;
