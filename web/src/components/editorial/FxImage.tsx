"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";

/**
 * A photo that is uncovered from the bottom up by a soft, curved edge of
 * glass while it settles from a slight close-up, and that bends under a moving
 * cursor. Give it several photos and changing `index` wipes one over the next
 * the same way.
 *
 * The plain <img> tags are always on the page underneath, so search engines,
 * reduced-motion visitors and browsers without WebGL simply get the photo.
 * It only draws while something is moving, so a still photo costs nothing.
 */
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D uA,uB;
uniform vec2 uRes,uSa,uSb,uFocus,uM,uV;
uniform float uP,uT,uFirst;
vec2 cover(vec2 u,vec2 s){float r=uRes.x/uRes.y,i=s.x/s.y;vec2 k=r>i?vec2(1.,i/r):vec2(r/i,1.);
  vec2 f=vec2(uFocus.x,1.-uFocus.y);return u*k+(1.-k)*f;}
vec3 A(vec2 u){return texture2D(uA,cover(clamp(u,0.,1.),uSa)).rgb;}
vec3 B(vec2 u){return texture2D(uB,cover(clamp(u,0.,1.),uSb)).rgb;}
void main(){
  float asp=uRes.x/uRes.y;
  vec2 d=(v-uM)*vec2(asp,1.);
  float g=exp(-dot(d,d)*14.);
  vec2 o=-uV*g;
  if(uP>=1.){gl_FragColor=vec4(B(v+o*.8).r,B(v+o).g,B(v+o*1.25).b,1.);return;}
  float zoom=1.-.16*(1.-uP);          // the photo settles from a slight close-up
  if(uFirst>1.5){gl_FragColor=vec4(B((v-.5)*mix(1.,zoom,.6)+.5),1.);return;}
  // A curved, slightly rippling edge climbs from the bottom to the top.
  float mid=sin(3.1416*uP);
  float edge=uP*1.34-.17+mid*(.13*(sin(3.1416*v.x)-.5)+.012*sin(v.x*9.+uT*2.2)+.008*sin(v.x*17.-uT*1.7));
  float k=edge-v.y;
  float band=exp(-k*k*190.);          // the glass rim along that edge
  vec2 b=(v-.5)*zoom+.5;
  b.y+=band*.07-(1.-uP)*.05;
  float s=band*.005;
  vec3 next=vec3(B(b+vec2(s,0.)).r,B(b).g,B(b-vec2(s,0.)).b)+band*.09;
  float m=smoothstep(-.006,.03,k);
  if(uFirst>.5){gl_FragColor=vec4(next*m,m);return;}
  vec2 a=v+vec2(0.,-uP*.10-band*.04);
  gl_FragColor=vec4(mix(A(a)*(1.-.35*uP),next,m),1.);
}`;

type Props = {
  images: { src: string; alt: string }[];
  index?: number;
  className?: string;
  /** Wait for this window event instead of scrolling into view. The frame does its own opening, so the photo only settles. */
  startOn?: string;
  /** Seconds to hold back, so neighbours follow one another. */
  delay?: number;
  /** Which part of the photo to keep when it is cropped, 0–1. */
  focus?: [number, number];
  priority?: boolean;
};

export function FxImage({ images, index = 0, className = "", startOn, focus = [0.5, 0.5], priority, delay = 0 }: Props) {
  const host = useRef<HTMLSpanElement>(null);
  const api = useRef<{ go: (k: number) => void } | null>(null);
  const idx = useRef(index);
  const srcs = images.map((x) => x.src).join("|");
  const [fx, fy] = focus;
  // the slides that aren't showing join the page when the visitor gets close
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (images.length < 2 || !host.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setAll(true); } }, { rootMargin: "700px 0px" });
    io.observe(host.current);
    return () => io.disconnect();
  }, [images.length]);

  useEffect(() => {
    idx.current = index;
    api.current?.go(index);
  }, [index]);

  useEffect(() => {
    const el = host.current;
    if (!el || prefersReducedMotion()) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;

    const sh = (type: number, s: string) => {
      const x = gl.createShader(type)!;
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(pr, n);
    const U = { a: u("uA"), b: u("uB"), res: u("uRes"), sa: u("uSa"), sb: u("uSb"), f: u("uFocus"), m: u("uM"), v: u("uV"), p: u("uP"), t: u("uT"), first: u("uFirst") };
    gl.uniform1i(U.a, 0);
    gl.uniform1i(U.b, 1);
    gl.uniform2f(U.f, fx, fy);

    const list = srcs.split("|");
    const tex: { t: WebGLTexture; w: number; h: number }[] = [];
    let dead = false, ready = false, started = false, visible = false, raf = 0;
    let from = idx.current, to = idx.current, p = 0, first = startOn ? 2 : 1, last = 0;
    let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, vx = 0, vy = 0;

    const size = () => {
      const r = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(el.clientWidth * r)), h = Math.max(1, Math.round(el.clientHeight * r));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const draw = (now: number) => {
      raf = 0;
      if (dead || !ready) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      if (started && p < 1) p = Math.min(1, p + dt / (first ? 1.5 : 1.25));
      if (p >= 1 && first) {
        first = 0;
        el.classList.remove("pre");
      }
      const k = 1 - Math.pow(0.0015, dt);
      const ox = mx, oy = my;
      mx += (tx - mx) * k;
      my += (ty - my) * k;
      vx += ((mx - ox) * 3.2 - vx) * 0.18;
      vy += ((my - oy) * 3.2 - vy) * 0.18;
      const cap = (n: number) => Math.max(-0.14, Math.min(0.14, n));
      const A = tex[from], B = tex[to];
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, A.t);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, B.t);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform2f(U.sa, A.w, A.h);
      gl.uniform2f(U.sb, B.w, B.h);
      gl.uniform2f(U.m, mx, my);
      gl.uniform2f(U.v, cap(vx), cap(vy));
      gl.uniform1f(U.p, p >= 1 ? 1 : 0.35 * p * p * (3 - 2 * p) + 0.65 * (1 - Math.pow(1 - p, 2.6)));
      gl.uniform1f(U.t, now / 1000);
      gl.uniform1f(U.first, first);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const moving = Math.abs(vx) + Math.abs(vy) > 0.0004 || Math.abs(tx - mx) + Math.abs(ty - my) > 0.001;
      if (visible && ((started && p < 1) || moving)) raf = requestAnimationFrame(draw);
      else last = 0;
    };
    const kick = () => {
      if (!raf && ready && !dead) raf = requestAnimationFrame(draw);
    };
    let hold: number | undefined;
    const start = () => {
      hold = window.setTimeout(() => {
        started = true;
        el.classList.remove("wait");
        kick();
      }, delay * 1000);
    };

    // Photos further down the page aren't fetched until the visitor is getting close.
    const load = () => Promise.all(
      list.map(async (s) => {
        const im = new Image();
        im.src = s;
        await im.decode();
        return im;
      }),
    )
      .then((ims) => {
        if (dead) return;
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        for (const im of ims) {
          const t = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, val);
          tex.push({ t, w: im.naturalWidth, h: im.naturalHeight });
        }
        ready = true;
        from = to = idx.current;
        size();
        el.appendChild(canvas);
        // Hide the plain photo only now that the drawn one is ready to take over.
        el.classList.add("pre");
        if (!started) el.classList.add("wait");
        kick();
      })
      .catch(() => {});

    api.current = {
      go: (k) => {
        if (k === to) return;
        if (!started) { from = to = k; kick(); return; }
        from = to;
        to = k;
        p = 0;
        first = 0;
        kick();
      },
    };

    const soon = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { soon.disconnect(); void load(); }
    }, { rootMargin: "700px 0px" });
    if (priority || startOn) void load();
    else soon.observe(el);

    const near = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    near.observe(el);
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { start(); seen.disconnect(); }
    }, { threshold: 0.18 });
    if (startOn) window.addEventListener(startOn, start, { once: true });
    else seen.observe(el);
    const ro = new ResizeObserver(() => { size(); kick(); });
    ro.observe(el);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = 1 - (e.clientY - r.top) / r.height;
      kick();
    };
    const enter = (e: PointerEvent) => {
      move(e);
      mx = tx;
      my = ty;
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    const lost = () => {
      canvas.remove();
      el.classList.remove("pre", "wait");
    };
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      dead = true;
      api.current = null;
      cancelAnimationFrame(raf);
      window.clearTimeout(hold);
      el.classList.remove("pre", "wait");
      soon.disconnect();
      near.disconnect();
      seen.disconnect();
      ro.disconnect();
      if (startOn) window.removeEventListener(startOn, start);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [srcs, startOn, fx, fy, delay, priority]);

  return (
    <span ref={host} className={`ed-fx ${className}`}>
      {images.map((x, k) => k !== index && !all ? null : (
        <img key={x.src} src={x.src} alt={k === index ? x.alt : ""} className={k === index ? "" : "off"} style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }} loading={priority ? undefined : "lazy"} fetchPriority={priority ? "high" : undefined} />
      ))}
    </span>
  );
}
