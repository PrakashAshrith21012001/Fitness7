"use client";

import { useRef, useState, type InputHTMLAttributes } from "react";
import { phoneOk, phoneProblem, tidyPhone } from "@f7/content/phone";

/**
 * A mobile number box that tidies itself while you type and says straight away
 * when the number is complete, or what is wrong with it, before the form is sent.
 */
export function PhoneInput({ defaultValue, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const [v, setV] = useState(() => tidyPhone(String(defaultValue ?? "")));
  const [left, setLeft] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const ok = phoneOk(v);
  const bad = phoneProblem(v, left);
  return (
    <>
      <span className="relative block">
        <input
          {...rest}
          ref={box}
          type="tel"
          inputMode="tel"
          value={v}
          onChange={(e) => {
            // keep the cursor where it was when someone fixes a digit in the middle
            const before = e.target.value.slice(0, e.target.selectionStart ?? 0).replace(/\D/g, "").length;
            const atEnd = e.target.selectionStart === e.target.value.length;
            const next = tidyPhone(e.target.value);
            setV(next);
            if (!atEnd) requestAnimationFrame(() => { const at = before > 5 ? before + 1 : before; box.current?.setSelectionRange(at, at); });
          }}
          onFocus={() => setLeft(false)}
          onBlur={() => setLeft(true)}
          aria-invalid={!!bad}
          className={className}
        />
        {ok ? (
          <svg viewBox="0 0 20 20" className="f7-draw pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-lime" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path pathLength={1} d="M4.5 10.5l3.6 3.6 7.4-8" /></svg>
        ) : null}
      </span>
      {bad ? <span role="status" className="tone-red mt-1 block text-xs font-semibold">{bad}</span> : null}
    </>
  );
}
