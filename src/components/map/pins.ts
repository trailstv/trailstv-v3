// Leaflet-free so it can render on the server (legend, SSR).
/**
 * Custom map markers: an SVG teardrop pin with a white glyph, built as a
 * Leaflet divIcon (see icons.ts). No image files, so there's no broken-default-icon bug, and
 * you can restyle every marker by editing MARKERS below.
 */

export type MarkerKind =
  | "trailhead" | "campground" | "boatLaunch" | "paddleSpot" | "riverGauge" | "climbing"
  | "ski" | "bike" | "horse" | "viewpoint" | "visitorCenter" | "webcam" | "park"
  | "backpack" | "raft" | "sup" | "fish" | "summit" | "iceAxe" | "snowshoe" | "swim" | "snorkel"
  | "cave" | "wildlife" | "star" | "car" | "camera";

/** 24×24 glyphs drawn in white inside the pin. */
const GLYPHS: Record<MarkerKind, string> = {
  trailhead: '<path d="M13 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-3 5 3-1 2 3 3 1-.5 1.8-3.8-1.2-1 3 2.3 2.4V22h-2v-4.1L10.5 16 9 22H7l2.2-9.6L8 13v3H6v-4.3L10 9Z"/>',
  campground: '<path d="M12 3 2 21h7l3-6 3 6h7L12 3Zm0 4.2L18.6 19h-2.4L12 11l-4.2 8H5.4L12 7.2Z"/>',
  boatLaunch: '<path d="M11 3v10H5l6-10Zm2 2 5 8h-5V5ZM3 15h18l-2.5 4.5a2 2 0 0 1-1.7 1H7.2a2 2 0 0 1-1.7-1L3 15Z"/>',
  paddleSpot: '<path d="M1.5 14.2c3.6-2.6 17.4-2.6 21 0-3.6 2.6-17.4 2.6-21 0Z"/><circle cx="12" cy="9.6" r="1.9"/><path d="m4.6 5.7 1.3-1.3 13.5 13.9-1.3 1.3L4.6 5.7Z"/><path d="M3 3.2 6.3 3l-.2 3.3L3 3.2Zm18 18-3.3.2.2-3.3 3.1 3.1Z"/>',
  riverGauge: '<path d="M2 15c2 0 2-1.5 4-1.5S8 15 10 15s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5v2c-2 0-2 1.5-4 1.5s-2-1.5-4-1.5-2 1.5-4 1.5-2-1.5-4-1.5-2 1.5-4 1.5v-2Zm0 4c2 0 2-1.5 4-1.5S8 19 10 19s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5v2c-2 0-2 1.5-4 1.5s-2-1.5-4-1.5-2 1.5-4 1.5-2-1.5-4-1.5-2 1.5-4 1.5v-2ZM12 2s5 5.3 5 8.5a5 5 0 0 1-10 0C7 7.3 12 2 12 2Z"/>',
  climbing: '<path d="M8 3h2l1 4 3-1 1 2-3 2 2 5-2 1-2-4-2 2v6H6v-7l2-3-1-3 1-4Zm9 1a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/>',
  ski: '<path d="M15 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-6 5 5 1 2 3 3 .5-.3 2-4-.7-1.2-1.6-1.6 2.6L15 17l-1 1-4-2.3 1.8-3.5L9 11l-2 2-1.5-1.3L9 8ZM2 19.5 21 15l.4 1.8-19 4.6L2 19.5Z"/>',
  bike: '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3.2 7.5H5.5M12.2 16.5 15.5 9M13.5 5.5h3"/></g>',
  horse: '<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M6.5 20.5V11a5.5 5.5 0 0 1 11 0v9.5"/></g><circle cx="6.5" cy="13" r="1" fill="#000" fill-opacity=".35"/><circle cx="17.5" cy="13" r="1" fill="#000" fill-opacity=".35"/>',
  viewpoint: '<path d="M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7Zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/>',
  visitorCenter: '<path d="M11 7h2v2h-2V7Zm0 4h2v6h-2v-6Zm1-9a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z"/>',
  webcam: '<path d="M4 6h11a2 2 0 0 1 2 2v1.5L21 7v10l-4-2.5V16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/>',
  park: '<path d="M12 2 5 13h4l-4 6h6v3h2v-3h6l-4-6h4L12 2Z"/>',
  backpack: '<path fill-rule="evenodd" d="M9 2.5h6V5h.5A3.5 3.5 0 0 1 19 8.5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V8.5A3.5 3.5 0 0 1 8.5 5H9V2.5Zm1.8 1.6V5h2.4v-.9h-2.4ZM8 12v4.5h8V12H8Zm1.6 1.6h4.8v1.3H9.6v-1.3Z"/>',
  raft: '<circle cx="8" cy="8.5" r="1.8"/><circle cx="15" cy="8.5" r="1.8"/><path d="M6.5 11h3l-1 2h-2zm7 0h3l-1 2h-2z"/><path d="M2.5 13h19a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 13Z"/><path d="M2 19c2 0 2-1.3 4-1.3S8 19 10 19s2-1.3 4-1.3 2 1.3 4 1.3 2-1.3 4-1.3v1.7c-2 0-2 1.3-4 1.3s-2-1.3-4-1.3-2 1.3-4 1.3-2-1.3-4-1.3-2 1.3-4 1.3V19Z"/>',
  sup: '<circle cx="10.5" cy="4.3" r="2"/><path d="M9.2 7.2h2.8l1.2 5.6h-1.6l-.6 3.4H9.3l.4-3.8-1.5-.6.9-4.6Z"/><path d="M16.3 3h1.4v13.5h-1.4z"/><path d="M2.5 17.5h19A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5Z"/>',
  fish: '<path fill-rule="evenodd" d="M2.5 12c3.2-4.3 8.5-5.4 12.6-3.2L19.5 5.5v13l-4.4-3.3C11 17.4 5.7 16.3 2.5 12Zm5.2-1.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/>',
  summit: '<path d="M2 21 10 10l3 4.2L16 10.5 22 21H2Z"/><path d="M9.6 2h1.4v8.2H9.6z"/><path d="M11 2.3l5.5 2.4L11 7.1V2.3Z"/>',
  iceAxe: '<path d="M4 4.6C8 3 13.5 3 18.5 4.7l-.6 2c-1.8-.5-3.7-.8-5.6-.9V19l-1.3 3-1.3-3V5.8c-1.6.1-3.2.4-4.8.9L4 4.6Z"/><path d="M18.5 4.7 21 7.5l-2.6-.6z"/>',
  snowshoe: '<path fill-rule="evenodd" d="M12 1.8c3.4 0 5.2 3.7 5.2 9.2S15.4 22.2 12 22.2 6.8 16.5 6.8 11 8.6 1.8 12 1.8Zm0 2c-1.9 0-3.2 2.9-3.2 7.2s1.3 9.2 3.2 9.2 3.2-4.9 3.2-9.2-1.3-7.2-3.2-7.2Z"/><path d="M8.3 8.6h7.4v1.7H8.3zm0 4.4h7.4v1.7H8.3z"/>',
  swim: '<circle cx="16.8" cy="6.6" r="2.2"/><path d="M3.8 12.2 10.4 7.8l3 2.5-2.6 1.7 3.3 1.4 4.9-2v2.3l-5 2-5.3-2.2-3.9 2-1-3.3Z"/><path d="M2 18.2c2 0 2-1.3 4-1.3s2 1.3 4 1.3 2-1.3 4-1.3 2 1.3 4 1.3 2-1.3 4-1.3v1.7c-2 0-2 1.3-4 1.3s-2-1.3-4-1.3-2 1.3-4 1.3-2-1.3-4-1.3-2 1.3-4 1.3v-1.7Z"/>',
  snorkel: '<path fill-rule="evenodd" d="M2.5 9.5a3.5 3.5 0 0 1 3.5-3.5h8.5a3.5 3.5 0 0 1 3.5 3.5v2.5a3.5 3.5 0 0 1-3.5 3.5h-2l-1.6-2.2H9.6L8 15.5H6a3.5 3.5 0 0 1-3.5-3.5V9.5ZM6 8a1.5 1.5 0 0 0-1.5 1.5V12A1.5 1.5 0 0 0 6 13.5h1l1.6-2.2h3.3l1.6 2.2h1a1.5 1.5 0 0 0 1.5-1.5V9.5A1.5 1.5 0 0 0 14.5 8H6Z"/><path d="M19.6 3h1.8v12.3a5.2 5.2 0 0 1-5.2 5.2H13v-1.8h3.2a3.4 3.4 0 0 0 3.4-3.4V3Z"/>',
  cave: '<path fill-rule="evenodd" d="M1.5 20.5C1.5 11 6 3.5 12 3.5s10.5 7.5 10.5 17h-21ZM12 9.5c-2.7 0-4.7 4.4-4.7 9h9.4c0-4.6-2-9-4.7-9Z"/>',
  wildlife: '<circle cx="6.5" cy="9.3" r="2.1"/><circle cx="10.4" cy="5.6" r="2.1"/><circle cx="15.2" cy="6" r="2.1"/><circle cx="18.6" cy="10.2" r="1.9"/><path d="M12 11.2c3.1 0 6.2 4.6 6.2 7.2 0 2-2 2.6-3.6 2.1-1-.3-1.7-.6-2.6-.6s-1.6.3-2.6.6C7.8 21 5.8 20.4 5.8 18.4c0-2.6 3.1-7.2 6.2-7.2Z"/>',
  star: '<path d="m12 2.3 2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8L12 2.3Z"/>',
  car: '<path fill-rule="evenodd" d="M6.4 4.5h11.2l2.6 6.3h.3A1.5 1.5 0 0 1 22 12.3V17h-2v2.2h-3V17H7v2.2H4V17H2v-4.7a1.5 1.5 0 0 1 1.5-1.5h.3l2.6-6.3Zm1.4 2-1.8 4.3h12l-1.8-4.3H7.8ZM6.6 12.7a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm10.8 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z"/>',
  camera: '<path fill-rule="evenodd" d="M9 4h6l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5L9 4Zm3 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/>',
};

export const MARKERS: Record<MarkerKind, { color: string; label: string }> = {
  trailhead: { color: "#3a6a8c", label: "Trailhead" },
  campground: { color: "#8a5a2b", label: "Campground" },
  boatLaunch: { color: "#2f6f80", label: "Boat Launch" },
  paddleSpot: { color: "#1f8a7a", label: "Kayak / Canoe Launch" },
  riverGauge: { color: "#5e9aa6", label: "River Gauge" },
  climbing: { color: "#a2462e", label: "Climbing" },
  ski: { color: "#4a6fa5", label: "Snow Route" },
  bike: { color: "#6b7a2b", label: "Bike Trail" },
  horse: { color: "#9a4f72", label: "Horse Trail" },
  viewpoint: { color: "#c27a3a", label: "Viewpoint" },
  visitorCenter: { color: "#5b4b8a", label: "Visitor Center" },
  webcam: { color: "#444", label: "Webcam" },
  park: { color: "#1e3a52", label: "Park" },
  backpack: { color: "#5a6e3a", label: "Backpacking" },
  raft: { color: "#2b7a9e", label: "Rafting" },
  sup: { color: "#2a8f9b", label: "Paddleboarding" },
  fish: { color: "#3d6f8f", label: "Fishing" },
  summit: { color: "#5c5f73", label: "Mountaineering" },
  iceAxe: { color: "#4c86a8", label: "Ice Climbing" },
  snowshoe: { color: "#5b7fb0", label: "Snowshoeing" },
  swim: { color: "#1f7fb3", label: "Swimming" },
  snorkel: { color: "#127a8a", label: "Snorkeling & Diving" },
  cave: { color: "#6b5640", label: "Caving" },
  wildlife: { color: "#7a5c2e", label: "Wildlife Watching" },
  star: { color: "#2f3a6b", label: "Stargazing" },
  car: { color: "#b0532c", label: "Scenic Driving" },
  camera: { color: "#6a4c93", label: "Photography" },
};

/** Each activity's own map pin: pick an activity on a park page and every pin uses its icon. */
export const ACTIVITY_PIN: Record<string, MarkerKind> = {
  hiking: "trailhead", backpacking: "backpack", camping: "campground", kayaking: "paddleSpot",
  rafting: "raft", paddleboarding: "sup", boating: "boatLaunch", fishing: "fish",
  "rock-climbing": "climbing", mountaineering: "summit", skiing: "ski", "cross-country-skiing": "ski",
  snowshoeing: "snowshoe", "ice-climbing": "iceAxe", "mountain-biking": "bike", "horseback-riding": "horse",
  swimming: "swim", snorkeling: "snorkel", caving: "cave", "wildlife-watching": "wildlife",
  stargazing: "star", "scenic-driving": "car", photography: "camera",
};

/** Trailheads are tinted by difficulty, like trail ratings on AllTrails. */
export const DIFFICULTY_COLORS: Record<string, string> = {
  easy: "#3c8d4f", moderate: "#3a6a8c", hard: "#c0563c", "very-hard": "#7d2a1d",
};

export function pinSvg(kind: MarkerKind, color: string, size = 36) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size * 1.25}" viewBox="0 0 36 45" aria-hidden="true">
    <path d="M18 44s15-15.2 15-26A15 15 0 0 0 3 18c0 10.8 15 26 15 26Z" fill="${color}" stroke="#fff" stroke-width="2"/>
    <g transform="translate(8 7) scale(.83)" fill="#fff">${GLYPHS[kind]}</g>
  </svg>`;
}

