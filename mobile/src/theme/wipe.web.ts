import { flushSync } from "react-dom";

let at = { x: 0, y: 0 };
if (typeof window !== "undefined") window.addEventListener("pointerdown", (e) => { at = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });

/** The new colours spread out in a circle from the finger. */
export function useWipe() {
  const run = (apply: () => void) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    if (!document.getElementById("f7-wipe")) document.head.insertAdjacentHTML("beforeend", "<style id=f7-wipe>::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}</style>");
    const { x, y } = at;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    void doc.startViewTransition(() => flushSync(apply)).ready.then(() => {
      document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 520, easing: "cubic-bezier(.16,1,.3,1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(() => {});
  };
  return { overlay: null, run };
}
