// Menus and dialogs scale out of the thing you pressed. Remembers the last pointer press
// and returns a ref callback that sets transform-origin to that point (centre when opened by keyboard).
let last: { x: number; y: number } | null = null;
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", (e) => { last = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener("keydown", () => { last = null; }, true);
}
export function growFrom(el: HTMLElement | null) {
  if (!el || !last) return;
  const r = el.getBoundingClientRect();
  el.style.transformOrigin = `${last.x - r.left}px ${last.y - r.top}px`;
}
