"use client";

import { useEffect, useRef, useState } from "react";
import { CheckMark } from "./check-mark";

// Put right after an <input>, inside a `relative` wrapper. Ticks the moment the field is valid and non-empty.
export function FieldTick() {
  const ref = useRef<HTMLSpanElement>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const input = ref.current?.previousElementSibling;
    if (!(input instanceof HTMLInputElement)) return;
    const check = () => setOk(input.value.trim() !== "" && input.checkValidity());
    check();
    input.addEventListener("input", check);
    return () => input.removeEventListener("input", check);
  }, []);
  return <span ref={ref} aria-hidden className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-success">{ok && <CheckMark className="size-4" />}</span>;
}
