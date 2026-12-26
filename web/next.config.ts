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
  images: {
    // Serve the photos as they are (they're already web-sized JPGs). On-the-fly
    // AVIF/WebP conversion with sharp pushed the 512 MB Render instance to ~900 MB
    // and crashed it. Blur placeholders and lazy loading still work.
    unoptimized: true,
  },
};

export default nextConfig;
