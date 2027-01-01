"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { ActivityPhoto } from "@/lib/sources/nps";

/** Photos above Trip Reports. Follows the activity buttons (?activity=…); tap a photo to see it large. */
export function PhotoStripClient({ photos, activityNames }: { photos: ActivityPhoto[]; activityNames: Record<string, string> }) {
  const activity = useSearchParams().get("activity");
  const shown = (activity ? photos.filter((p) => p.activities.includes(activity)) : photos).slice(0, activity ? 8 : 10);
  const [open, setOpen] = useState<ActivityPhoto | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  if (!shown.length) return null;
  const title = activity && activityNames[activity] ? `${activityNames[activity]} Photos` : "Photos";
  return (
    <section aria-labelledby="park-photos" className="photo-strip">
      <h2 id="park-photos">{title}</h2>
      <ul className="photo-row">
        {shown.map((p) => (
          <li key={p.id}>
            <figure>
              <button type="button" className="photo-thumb" onClick={() => setOpen(p)} aria-label={`View larger: ${p.alt}`}>
                <Image src={p.src} alt={p.alt} fill sizes="(max-width: 600px) 60vw, 220px" style={{ objectFit: "cover" }} />
                {p.source === "trailstv" && <span className="photo-badge">TrailsTV</span>}
              </button>
              <figcaption className="small">{p.caption}<br /><span className="muted">{p.credit}</span></figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="photo-lightbox" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === dialog.current) setOpen(null); }} aria-label={open?.alt}>
        {open && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.src} alt={open.alt} />
            <figcaption>{open.caption} <span>· {open.credit}</span></figcaption>
          </figure>
        )}
        <button type="button" className="photo-close" onClick={() => setOpen(null)} aria-label="Close photo">×</button>
      </dialog>
    </section>
  );
}
