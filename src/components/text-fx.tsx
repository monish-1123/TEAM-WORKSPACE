"use client";

import { motion, useReducedMotion } from "motion/react";
import { Fragment, useLayoutEffect, useRef } from "react";
import { duration, ease } from "@/lib/motion";

// Masked reveal: each word slides up out of a clipping box as the heading scrolls into view.
// The clipping box (not the moving word) is what the viewport observer watches; the word starts clipped out of sight.
export function MaskedText({ text, as: Tag = "h2", className }: { text: string; as?: "h1" | "h2" | "h3"; className?: string }) {
  return (
    <Tag className={className}>
      {text.split(" ").map((w, i, all) => (
        <Fragment key={i}>
          <motion.span initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
            <motion.span className="inline-block" variants={{ hidden: { y: "110%" }, show: { y: 0, transition: { duration: duration.page, delay: Math.min(i, 8) * 0.04, ease } } }}>{w}</motion.span>
          </motion.span>
          {i < all.length - 1 && " "}
        </Fragment>
      ))}
    </Tag>
  );
}

const GLYPHS = "abcdefghijklmnopqrstuvwxyz";

// Text decode: letters flicker through random glyphs and settle left to right (~0.9s, once).
// The real text stays in the layout (invisible while decoding), so nothing jumps and screen readers read it normally.
export function Decode({ text, className }: { text: string; className?: string }) {
  const real = useRef<HTMLSpanElement>(null);
  const fx = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useLayoutEffect(() => {
    const r = real.current, f = fx.current;
    if (!r || !f || reduce) return;
    r.style.opacity = "0";
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const settled = Math.floor(p * text.length);
      f.textContent = text.split("").map((c, i) => (i < settled || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join("");
      if (p < 1) raf = requestAnimationFrame(frame);
      else { f.textContent = ""; r.style.opacity = ""; }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); r.style.opacity = ""; f.textContent = ""; };
  }, [text, reduce]);
  return (
    <span className={`relative inline-block ${className ?? ""}`}>
      <span ref={real}>{text}</span>
      <span ref={fx} aria-hidden className="pointer-events-none absolute inset-0" />
    </span>
  );
}
