// Builds the browser version of the app into web/public/app (live at fitness7gym.in/app).
// Run from anywhere:  node mobile/scripts/export-web.mjs   — then commit web/public/app.
import { execSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(mobile, "../web/public/app");
const config = path.join(mobile, "app.json");
const original = readFileSync(config, "utf8");
try {
  // /app is only for this export; the phone builds must not have it
  const j = JSON.parse(original);
  j.expo.experiments = { ...j.expo.experiments, baseUrl: "/app" };
  writeFileSync(config, JSON.stringify(j, null, 2) + "\n");
  // local mode on purpose, the same as the test APK: no Supabase keys baked in
  execSync("npx expo export --platform web --output-dir dist-app --clear", { cwd: mobile, stdio: "inherit", env: { ...process.env, EXPO_NO_DOTENV: "1", EXPO_PUBLIC_API_URL: "https://fitness7gym.in" } });
} finally {
  writeFileSync(config, original);
}
rmSync(out, { recursive: true, force: true });
cpSync(path.join(mobile, "dist-app"), out, { recursive: true });
rmSync(path.join(mobile, "dist-app"), { recursive: true, force: true });
console.log("Browser app written to web/public/app");
