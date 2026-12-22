"use client";

import { useEffect, useState } from "react";
import { CountUp } from "./motion";

const played = new Set<string>(); // ids whose first-load count-up already ran this session

// First load: counts up once. Later changes: digits roll like an odometer.
export function Num({ id, value, suffix = "" }: { id: string; value: number; suffix?: string }) {
  const [first] = useState(() => !played.has(id));
  const [initial] = useState(value);
  const [from, setFrom] = useState(value); // value shown before the latest change
  const [prev, setPrev] = useState(value);
  useEffect(() => { played.add(id); }, [id]);
  if (value !== prev) { setFrom(prev); setPrev(value); }
  return first && value === initial ? <CountUp to={value} suffix={suffix} /> : <Odometer from={from} value={value} suffix={suffix} />;
}

function Odometer({ from, value, suffix }: { from: number; value: number; suffix: string }) {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const digits = String(Math.round(shown)).split("");
  return (
    <span className="inline-flex tabular-nums" aria-label={`${value}${suffix}`}>
      {digits.map((d, i) => (
        <span key={digits.length - i} aria-hidden className="inline-block h-[1.2em] overflow-hidden leading-[1.2]">
          <span className="block transition-transform duration-[var(--dur-panel)] ease-[var(--ease-out)]" style={{ transform: `translateY(${-Number(d) * 1.2}em)` }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n} className="block h-[1.2em]">{n}</span>)}
          </span>
        </span>
      ))}
      <span aria-hidden>{suffix}</span>
    </span>
  );
}
