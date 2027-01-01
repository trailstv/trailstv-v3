const NOTICES: Record<string, string> = {
  granted: "Access granted. It's active immediately.",
  revoked: "Access revoked.",
  "made-admin": "User is now an admin.",
  "removed-admin": "Admin role removed.",
  "video-saved": "Video saved. It's on the site now (refresh the park page to see it).",
  "video-deleted": "Video deleted.",
  "photo-hide": "Photo hidden from the park page.",
  "photo-show": "Photo is showing on the park page again.",
  "photo-delete": "Photo deleted.",
  "report-hide": "Report hidden. It no longer shows on the site.",
  "report-show": "Report is showing again, and its flags were cleared.",
  "report-clear-flags": "Flags cleared. The report stays up.",
  "report-delete": "Report deleted for good.",
};

export function Notice({ notice, error }: { notice?: string; error?: string }) {
  if (error) return <div className="notice warn">⚠️ {error}</div>;
  if (notice && NOTICES[notice]) return <div className="notice">✓ {NOTICES[notice]}</div>;
  return null;
}
