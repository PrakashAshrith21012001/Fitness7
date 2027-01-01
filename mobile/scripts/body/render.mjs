/**
 * Draws the app's body figure from our own athlete (web/public/models/athlete.glb,
 * built from CC0 parts): 13 views from front to back, in layers.
 *   node mobile/scripts/body/render.mjs <out dir> [degrees,degrees]
 * then: python3 mobile/scripts/body/pack.py <out dir>
 */
import { createServer } from "node:http"; import { readFile, mkdir, writeFile } from "node:fs/promises"; import { join, extname } from "node:path"; import { chromium } from "playwright";
const root = join(import.meta.dirname, "../../.."), out = process.argv[2], degs = process.argv[3]?.split(",").map(Number) ?? Array.from({ length: 13 }, (_, i) => i * 15);
await mkdir(out, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript" };
const srv = createServer(async (q, r) => { try { const p = join(root, decodeURIComponent(q.url.split("?")[0])); r.setHeader("content-type", mime[extname(p)] ?? "application/octet-stream"); r.end(await readFile(p)); } catch { r.statusCode = 404; r.end(); } }).listen(4599);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage();
p.on("console", (m) => { if (m.type() === "error") console.log(m.text().slice(0, 600)); }); p.on("pageerror", (e) => console.log(e.message));
await p.goto("http://localhost:4599/mobile/scripts/body/render.html"); await p.waitForFunction("window.ready", null, { timeout: 60000 });
const layers = [["base", 0, -1], ["water", 1, -1], ...(await p.evaluate("AREA_KEYS")).map((k, i) => [k, 2, i])];
for (const d of degs) for (const [n, m, a] of layers) await writeFile(join(out, `${n}-${d}.png`), Buffer.from((await p.evaluate(([d, m, a]) => window.shot(d, m, a), [d, m, a])).split(",")[1], "base64"));
await b.close(); srv.close(); console.log(degs.length, "views,", layers.length, "layers");
