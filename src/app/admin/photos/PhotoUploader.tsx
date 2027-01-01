"use client";
import { useState } from "react";
import { upload } from "@vercel/blob/client";

/** Upload a photo straight to Vercel Blob, then save its park, activity, caption and credit. */
export function PhotoUploader({ parks, activities, defaultPark }: { parks: { code: string; name: string }[]; activities: { slug: string; name: string }[]; defaultPark?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get("file") as File | null;
    if (!file || !file.size) return setMsg({ ok: false, text: "Choose a photo first." });
    if (file.size > 10 * 1024 * 1024) return setMsg({ ok: false, text: "That photo is over 10 MB. Export a smaller copy and try again." });
    setBusy(true);
    setMsg(null);
    try {
      const parkCode = String(f.get("parkCode"));
      const blob = await upload(`photos/${parkCode}/${file.name.replace(/[^\w.-]+/g, "-")}`, file, { access: "public", handleUploadUrl: "/api/admin/photos/upload" });
      const res = await fetch("/api/admin/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: blob.url, pathname: blob.pathname, parkCode, activity: String(f.get("activity")) || null, caption: f.get("caption"), alt: f.get("alt"), credit: f.get("credit") }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Couldn't save the photo");
      setMsg({ ok: true, text: "Photo saved. It's on the park page now." });
      form.reset();
      setPreview(null);
      window.location.reload();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card report admin-photo-form" onSubmit={submit}>
      <h2 style={{ marginTop: 0 }}>Add a Photo</h2>
      <label className="photo-drop">
        {preview ? <img src={preview} alt="" /> : <span>Choose a photo · JPG, PNG or WebP, up to 10 MB</span>}
        <input name="file" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e) => { const fl = e.target.files?.[0]; setPreview(fl ? URL.createObjectURL(fl) : null); }} />
      </label>
      <div className="form-row">
        <label>Park
          <select name="parkCode" required defaultValue={defaultPark ?? ""}>
            <option value="" disabled>Choose a park…</option>
            {parks.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
        </label>
        <label>Activity
          <select name="activity" defaultValue="">
            <option value="">Any (shows in the overview)</option>
            {activities.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
          </select>
        </label>
      </div>
      <label>Caption <input name="caption" required maxLength={140} placeholder="Sea caves at Scorpion Anchorage" /></label>
      <label>Description for screen readers <input name="alt" required maxLength={200} placeholder="Two kayakers entering a sea cave on Santa Cruz Island" /></label>
      <label>Credit <input name="credit" required maxLength={100} defaultValue="Ted Moore / TrailsTV" /></label>
      <button disabled={busy}>{busy ? "Uploading…" : "Save Photo"}</button>
      {msg && <p className="small" role={msg.ok ? "status" : "alert"} style={{ color: msg.ok ? "var(--success)" : "var(--danger)", margin: 0 }}>{msg.text}</p>}
    </form>
  );
}
