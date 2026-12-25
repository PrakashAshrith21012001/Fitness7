"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * The programme object as a field of dots. Strength is the real
 * dumbbell photo with the dots resting faintly on it (hover to bring them up); for Conditioning the same dots fly apart and settle as a
 * kettlebell, and for Treks as a ridge with the sun coming up. The dots step
 * aside for the cursor and burst when clicked.
 */
const N = 560; // drawing size the shapes are sampled from
type Shape = { x: Float32Array; y: Float32Array; r: Float32Array; lime: Uint8Array; n: number };

function pad() {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}

function kettlebell() {
  const [c, g] = pad();
  g.lineCap = "round";
  // handle
  const h = g.createLinearGradient(170, 60, 390, 200);
  h.addColorStop(0, "#fff");
  h.addColorStop(1, "#666");
  g.strokeStyle = h;
  g.lineWidth = 44;
  g.beginPath();
  g.moveTo(196, 262);
  g.bezierCurveTo(150, 60, 410, 60, 364, 262);
  g.stroke();
  // body
  const b = g.createRadialGradient(222, 278, 14, 280, 340, 165);
  b.addColorStop(0, "#fff");
  b.addColorStop(0.45, "#9a9a9a");
  b.addColorStop(1, "#2e2e2e");
  g.fillStyle = b;
  g.beginPath();
  g.arc(280, 345, 150, 0, 7);
  g.fill();
  g.clearRect(0, 482, N, 80);
  // lime plate
  g.fillStyle = "#8cba3d";
  g.beginPath();
  g.arc(280, 352, 62, 0, 7);
  g.fill();
  return c;
}

function ridge() {
  const [c, g] = pad();
  g.fillStyle = "#8cba3d";
  g.beginPath();
  g.arc(372, 168, 62, 0, 7);
  g.fill();
  const peak = (pts: number[][], fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  // far ridge, then the main peak with a lit side and a shaded side
  peak([[250, 470], [330, 300], [392, 226], [440, 286], [476, 270], [548, 470]], "#4b4b4b");
  peak([[20, 470], [96, 356], [140, 320], [236, 128], [262, 210], [240, 280], [276, 350], [250, 470]], "#f4f4f4");
  peak([[236, 128], [262, 210], [240, 280], [276, 350], [250, 470], [440, 470], [372, 340], [338, 300], [290, 186]], "#7a7a7a");
  return c;
}

async function photo(src: string) {
  const im = new Image();
  im.src = src;
  await im.decode();
  const [c, g] = pad();
  g.drawImage(im, 0, 0, N, N);
  return c;
}

/** Turn a drawing into dots: brighter areas get bigger dots. */
function sample(c: HTMLCanvasElement, grid: number, isPhoto: boolean): Shape {
  const d = c.getContext("2d")!.getImageData(0, 0, N, N).data;
  const X: number[] = [], Y: number[] = [], R: number[] = [], L: number[] = [];
  const step = N / grid;
  for (let j = 0; j < grid * 1.15; j++)
    for (let i = 0; i < grid; i++) {
      const x = (i + (j % 2 ? 0.75 : 0.25)) * step, y = (j + 0.5) * step * 0.87;
      if (x >= N || y >= N) continue;
      let r = 0, g = 0, b = 0, a = 0, k = 0;
      for (let v = -2; v <= 2; v += 2)
        for (let u = -2; u <= 2; u += 2) {
          const o = (Math.min(N - 1, Math.max(0, Math.round(y + v))) * N + Math.min(N - 1, Math.max(0, Math.round(x + u)))) * 4;
          r += d[o]; g += d[o + 1]; b += d[o + 2]; a += d[o + 3]; k++;
        }
      r /= k; g /= k; b /= k; a /= k * 255;
      let l = ((r + g + b) / 765) * a;
      if (isPhoto) l = Math.max(0, l - 0.16) * 1.9; // drop the photo's dark backdrop
      if (l < 0.05 || (isPhoto && y < N * 0.22)) continue; // the haze above the dumbbell is not part of it
      X.push(x / N - 0.5); Y.push(y / N - 0.5);
      R.push(Math.min(1, 0.24 + Math.pow(l, 0.75) * 0.76));
      L.push(!isPhoto && g > b * 1.6 ? 1 : 0);
    }
  return { x: Float32Array.from(X), y: Float32Array.from(Y), r: Float32Array.from(R), lime: Uint8Array.from(L), n: X.length };
}

export function DotMorph({ shape, photoSrc }: { shape: number; photoSrc: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(shape);
  const kick = useRef<(burst: boolean) => void>(() => {});

  useEffect(() => {
    if (want.current === shape) return;
    want.current = shape;
    kick.current(true);
  }, [shape]);

  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext("2d");
    if (!g) return;
    const still = prefersReducedMotion();
    const grid = window.innerWidth < 861 ? 46 : 60;
    let shapes: Shape[] = [], M = 0, order: Uint16Array[] = [];
    let px = new Float32Array(0), py = px, pr = px, vx = px, vy = px, seed = px;
    let raf = 0, on = false, dead = false, S = 0, mx = 9, my = 9;

    const size = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      S = cv.clientWidth;
      cv.width = cv.height = Math.round(S * k);
      g.setTransform(k, 0, 0, k, 0, 0);
    };
    const frame = (now: number) => {
      raf = 0;
      if (dead || !M) return;
      const s = shapes[want.current], o = order[want.current];
      const dot = (1 / grid) * 0.52 * S;
      g.clearRect(0, 0, S, S);
      const cream = new Path2D(), lime = new Path2D();
      const t = now / 1000;
      for (let i = 0; i < M; i++) {
        const has = i < s.n;
        const q = o[has ? i : i % s.n];
        const wob = still ? 0 : Math.sin(t * 1.3 + s.x[q] * 9 + s.y[q] * 5) * 0.0035;
        const gx = s.x[q], gy = s.y[q] + wob, gr = has ? s.r[q] : 0;
        if (still) { px[i] = gx; py[i] = gy; pr[i] = gr; }
        else {
          const dx = px[i] - mx, dy = py[i] - my, d2 = dx * dx + dy * dy;
          if (d2 < 0.018) {
            const f = (0.018 - d2) * 0.24, d = Math.sqrt(d2) + 1e-4;
            vx[i] += (dx / d) * f;
            vy[i] += (dy / d) * f;
          }
          const k = 0.028 + seed[i] * 0.03;
          vx[i] = (vx[i] + (gx - px[i]) * k) * 0.83;
          vy[i] = (vy[i] + (gy - py[i]) * k) * 0.83;
          px[i] += vx[i];
          py[i] += vy[i];
          pr[i] += (gr - pr[i]) * 0.08;
        }
        const r = pr[i] * dot;
        if (r < 0.15) continue;
        const X = (px[i] + 0.5) * S, Y = (py[i] + 0.5) * S;
        const path = s.lime[q] ? lime : cream;
        path.moveTo(X + r, Y);
        path.arc(X, Y, r, 0, 6.2832);
      }
      g.fillStyle = "#f3f4ef";
      g.fill(cream);
      g.fillStyle = "#8cba3d";
      g.fill(lime);
      if (on && !still) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && !dead && M) raf = requestAnimationFrame(frame);
    };
    const burst = (cx: number, cy: number, f: number) => {
      for (let i = 0; i < M; i++) {
        const dx = px[i] - cx, dy = py[i] - cy, d = Math.hypot(dx, dy) + 0.05;
        const a = Math.atan2(dy, dx) + (seed[i] - 0.5) * 1.6;
        const e = (f * (0.4 + seed[i])) / (1 + d * 4);
        vx[i] += Math.cos(a) * e;
        vy[i] += Math.sin(a) * e;
      }
    };
    kick.current = (b) => {
      if (b && !still) burst(0, 0, 0.055);
      run();
    };

    photo(photoSrc)
      .then((ph) => {
        if (dead) return;
        shapes = [sample(ph, grid, true), sample(kettlebell(), grid, false), sample(ridge(), grid, false)];
        M = Math.max(...shapes.map((s) => s.n));
        px = new Float32Array(M); py = new Float32Array(M); pr = new Float32Array(M);
        vx = new Float32Array(M); vy = new Float32Array(M); seed = new Float32Array(M);
        // Each dot keeps a random partner in the other shapes, so the swarm crosses over itself.
        order = shapes.map((s) => {
          const a = Uint16Array.from({ length: s.n }, (_, k) => k);
          for (let k = s.n - 1; k > 0; k--) {
            const j = Math.floor(Math.random() * (k + 1));
            [a[k], a[j]] = [a[j], a[k]];
          }
          return a;
        });
        for (let i = 0; i < M; i++) {
          const a = Math.random() * 6.283, d = 0.35 + Math.random() * 0.25;
          px[i] = Math.cos(a) * d;
          py[i] = Math.sin(a) * d;
          seed[i] = Math.random();
        }
        size();
        run();
      })
      .catch(() => {});

    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) run();
    });
    io.observe(cv);
    const ro = new ResizeObserver(() => { size(); run(); });
    ro.observe(cv);
    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") [mx, my] = at(e); };
    const leave = () => { mx = my = 9; };
    const down = (e: PointerEvent) => {
      if (still) return;
      const [x, y] = at(e);
      burst(x, y, 0.09);
    };
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerleave", leave);
    cv.addEventListener("pointerdown", down);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointerdown", down);
    };
  }, [photoSrc]);

  return <canvas ref={ref} className={`ed-dots${shape === 0 ? " rest" : ""}`} aria-hidden />;
}
