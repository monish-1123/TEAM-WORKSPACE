// "Basket fly": a chip with the new task's title arcs from the button to its place in the sidebar.
// X and Y use different easings, so the path bends. Plain DOM + Web Animations, no React state; skipped on reduced motion.
export function flyToSidebar(from: Element, label: string, hrefs: string[]) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = hrefs.map((h) => document.querySelector<HTMLElement>(`aside a[href="${h}"], nav a[href="${h}"]`)).find((el) => el && el.offsetParent);
  if (!target) return;
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dx = b.left + 28 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const outer = document.createElement("div");
  const chip = document.createElement("div");
  outer.style.cssText = `position:fixed;left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;z-index:100;pointer-events:none`;
  chip.textContent = label.length > 24 ? `${label.slice(0, 23)}…` : label;
  chip.style.cssText = "transform:translate(-50%,-50%);padding:4px 10px;border-radius:9999px;font:500 12px/1.3 system-ui;white-space:nowrap;background:var(--primary);color:var(--primary-foreground);box-shadow:0 6px 16px rgb(0 0 0/.25)";
  outer.append(chip);
  document.body.append(outer);
  const t = 620;
  outer.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], { duration: t, easing: "cubic-bezier(0.3, 0, 0.5, 1)", fill: "forwards" });
  chip.animate([{ translate: "0 0", scale: "1", opacity: 1 }, { translate: `0 ${dy}px`, scale: "0.55", opacity: 0.2 }], { duration: t, easing: "cubic-bezier(0.55, 0, 0.9, 0.6)", fill: "forwards" })
    .finished.then(() => {
      outer.remove();
      target.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }, () => outer.remove());
}
