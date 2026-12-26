import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => { window.addEventListener("tw-pref", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("tw-pref", cb); window.removeEventListener("storage", cb); }; };

/** A yes/no choice kept in this browser; `initial` counts until the person makes one. */
export function useRemembered(key: string, initial: boolean) {
  const saved = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  return saved === null ? initial : saved === "1";
}

export function remember(key: string, on: boolean) {
  localStorage.setItem(key, on ? "1" : "0");
  window.dispatchEvent(new Event("tw-pref"));
}
