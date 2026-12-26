"use client";

import { useId, useRef, useState } from "react";
import { typing, type Person } from "@/lib/mentions";

/** A text area that offers names after an @. `onPick` hears who was chosen, for people who share a name. */
export function MentionBox({ people, onPick, className = "", ...props }: { people: Person[]; onPick: (p: Person) => void } & React.ComponentProps<"textarea">) {
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const [at, setAt] = useState<{ from: number; query: string } | null>(null);
  const [active, setActive] = useState(0);
  const [closed, setClosed] = useState(-1); // the @ where Escape was pressed
  const found = at && at.from !== closed ? people.filter((p) => p.name.toLowerCase().includes(at.query)).slice(0, 6) : [];
  const look = () => {
    const t = box.current;
    if (!t) return; // the page was just left
    const now = t.selectionStart === t.selectionEnd ? typing(t.value, t.selectionStart) : null;
    if (now?.from !== at?.from || now?.query !== at?.query) { setAt(now); setActive(0); }
    if (now?.from !== closed) setClosed(-1);
  };
  const pick = (p: Person) => {
    const t = box.current!;
    t.setRangeText(`@${p.name} `, at!.from, t.selectionStart, "end");
    onPick(p);
    setAt(null);
    t.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!found.length || e.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) setActive((active + step + found.length) % found.length);
    else if (e.key === "Enter" || e.key === "Tab") pick(found[active]);
    else if (e.key === "Escape") setClosed(at!.from);
    else return;
    e.preventDefault();
  };
  return (
    <div className="relative">
      <textarea ref={box} {...props} className={className} onInput={look} onClick={look} onKeyUp={look} onKeyDown={onKeyDown} onBlur={() => setAt(null)}
        aria-autocomplete="list" aria-controls={found.length ? id : undefined} aria-activedescendant={found.length ? `${id}-${active}` : undefined} />
      {found.length > 0 && (
        <ul id={id} role="listbox" aria-label="People" className="absolute top-full left-0 z-20 mt-1 w-full max-w-xs rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md">
          {found.map((p, i) => (
            // pressing must not take the cursor out of the text
            <li key={p.id} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(p); }} onMouseEnter={() => setActive(i)}
              className={`cursor-pointer truncate rounded px-2 py-1.5 pointer-coarse:py-2.5 ${i === active ? "bg-accent" : ""}`}>{p.name}</li>
          ))}
        </ul>
      )}
      <p className="sr-only" role="status">{found.length ? `${found.length} people found. Use the arrow keys, then Enter.` : ""}</p>
    </div>
  );
}
