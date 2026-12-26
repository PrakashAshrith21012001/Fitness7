"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * Every submit button in the admin. While the form is saving it can't be
 * pressed again (a double tap used to record a payment twice). With `confirm`,
 * the first tap asks and the second tap does it.
 */
export function SubmitButton({ children, confirm, disabled, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { confirm?: string }) {
  const { pending } = useFormStatus();
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => setAsked(false), 5000);
    return () => clearTimeout(t);
  }, [asked]);
  const ask = !!confirm && !asked;
  return (
    <button {...rest} className={className} type="submit" disabled={disabled || pending} aria-busy={pending} onClick={(e) => { if (ask) { e.preventDefault(); setAsked(true); } }}>
      {pending ? "Saving…" : confirm && asked ? confirm : children}
    </button>
  );
}
