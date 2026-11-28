"use client";

import { useMemo, useState } from "react";
import { parseVideoUrl, embedUrl } from "@/lib/video-url";

export interface VideoFormValues {
  parkCode: string; title: string; url: string; activity: string; access: "free" | "plus";
  duration: string; description: string; poster: string; trailId: string; publishedAt: string; order: number; live: boolean;
}

/**
 * Add / edit a video. A plain form POST (works even if JavaScript fails); the script only adds
 * the live preview and a suggested title.
 */
export function VideoForm({
  action, values, places, activities, submitLabel,
}: {
  action: string;
  values: VideoFormValues;
  places: { code: string; name: string }[];
  activities: { slug: string; name: string }[];
  submitLabel: string;
}) {
  const [url, setUrl] = useState(values.url);
  const [park, setPark] = useState(values.parkCode);
  const [activity, setActivity] = useState(values.activity);
  const [title, setTitle] = useState(values.title);
  const [titleTouched, setTitleTouched] = useState(Boolean(values.title));
  const [access, setAccess] = useState(values.access);
  const [more, setMore] = useState(Boolean(values.poster || values.trailId || values.order));

  const source = useMemo(() => (url.trim() ? parseVideoUrl(url.trim()) : null), [url]);
  const placeName = places.find((p) => p.code === park)?.name ?? "";
  const actName = activities.find((a) => a.slug === activity)?.name ?? "";
  // Suggest a title until the admin types their own.
  const suggested = park === "home" ? "Welcome to TrailsTV" : placeName ? (actName ? `${actName} in ${placeName.replace(/ National Park.*$/, "")}` : `Welcome to ${placeName}`) : "";
  const shownTitle = titleTouched ? title : suggested;

  return (
    <form action={action} method="post" className="report card video-form">
      <div className="video-form-grid">
        <div className="video-form-fields">
          <label className="small">Where it plays
            <select name="parkCode" required value={park} onChange={(e) => setPark(e.target.value)}>
              <option value="" disabled>Choose a park…</option>
              {places.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </label>

          {park !== "home" && (
            <label className="small">Activity
              <select name="activity" value={activity} onChange={(e) => setActivity(e.target.value)}>
                <option value="">Park intro (plays on Overview and any activity without its own video)</option>
                {activities.map((a) => <option key={a.slug} value={a.slug}>{a.name} only</option>)}
              </select>
            </label>
          )}

          <label className="small">YouTube or Vimeo link
            <input name="url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…  or  https://vimeo.com/…" />
          </label>
          {url.trim() && !source && <p className="form-hint warn">That doesn&apos;t look like a YouTube or Vimeo link yet.</p>}

          <label className="small">Title
            <input name="title" required maxLength={140} value={shownTitle} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} />
          </label>

          <fieldset className="radio-row">
            <legend className="small">Who can watch</legend>
            <label><input type="radio" name="access" value="free" checked={access === "free"} onChange={() => setAccess("free")} /> Everyone (free)</label>
            <label><input type="radio" name="access" value="plus" checked={access === "plus"} onChange={() => setAccess("plus")} /> TrailsTV+ members only</label>
          </fieldset>
          {access === "plus" && source?.provider === "youtube" && (
            <p className="form-hint warn">Members-only videos on YouTube can still be found on YouTube itself. For real privacy, upload to Vimeo and limit embedding to trailstv.com.</p>
          )}

          <div className="two-col">
            <label className="small">Length (optional)
              <input name="duration" defaultValue={values.duration} placeholder="1:30" pattern="(\d{1,2}:)?\d{1,2}:\d{2}" />
            </label>
            <label className="small">Published (optional)
              <input name="publishedAt" type="date" defaultValue={values.publishedAt} />
            </label>
          </div>

          <label className="small">Description (optional, helps Google)
            <textarea name="description" rows={3} maxLength={2000} defaultValue={values.description} />
          </label>

          <label className="check"><input type="checkbox" name="live" defaultChecked={values.live} /> Show on the site (untick to save as a draft)</label>

          <button type="button" className="link-btn small" onClick={() => setMore((m) => !m)}>{more ? "▾" : "▸"} More options</button>
          <div hidden={!more} className="more-options">
            <label className="small">Poster image link (optional; YouTube makes one automatically)
              <input name="poster" type="url" defaultValue={values.poster} placeholder="https://…" />
            </label>
            <label className="small">Also show on a trail page (trail id, optional)
              <input name="trailId" defaultValue={values.trailId} placeholder="e.g. zion-angels-landing" />
            </label>
            <label className="small">Order (lower plays first if a park has two intros)
              <input name="order" type="number" min={-999} max={999} defaultValue={values.order} />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit">{submitLabel}</button>
            <a className="btn-outline" href={park ? `/admin/videos?park=${park}` : "/admin/videos"}>Cancel</a>
          </div>
        </div>

        <div className="video-preview">
          <div className="small muted">Preview</div>
          {source ? (
            <iframe
              key={`${source.provider}-${source.videoId}`}
              src={embedUrl(source).replace("autoplay=1", "autoplay=0")}
              title="Video preview"
              allow="encrypted-media; picture-in-picture; fullscreen"
              loading="lazy"
            />
          ) : (
            <div className="video-preview-empty">Paste a link to preview it here</div>
          )}
          {park && <p className="small muted" style={{ margin: ".5rem 0 0" }}>Plays {park === "home" ? "on the homepage, below the map" : `on the ${placeName} page${actName ? `, when someone taps ${actName}` : ", in the big panel on the left"}`}.</p>}
        </div>
      </div>
    </form>
  );
}
