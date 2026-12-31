"use client";
import { useState } from "react";

/** Shows the first few items, with a button for the rest. */
export function ShowMoreList({ items, first = 5 }: { items: React.ReactNode[]; first?: number }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="nearby-state-parks">{(all ? items : items.slice(0, first)).map((it, i) => <li key={i}>{it}</li>)}</ul>
      {items.length > first && (
        <button type="button" className="btn-link small" onClick={() => setAll((v) => !v)} aria-expanded={all}>
          {all ? "Show fewer" : `Show all ${items.length}`}
        </button>
      )}
    </>
  );
}
