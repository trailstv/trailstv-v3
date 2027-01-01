import "server-only";
import { fetchSource } from "./http";
import type { SourceResult } from "../types";

// National Weather Service – free, no key, requires a User-Agent.
const BASE = "https://api.weather.gov";
const ATTR = "National Weather Service (weather.gov)";
const headers = () => ({
  // weather.gov blocks generic User-Agents, so always identify the site and a real contact.
  "User-Agent": process.env.NWS_USER_AGENT || "TrailsTV/1.0 (https://trailstv.com; trailstv@gmail.com)",
  Accept: "application/geo+json",
});

export interface ForecastPeriod {
  name: string;
  startTime: string;
  endTime: string;
  isDaytime: boolean;
  temperature: number;
  temperatureUnit: string;
  windSpeed: string;
  windDirection: string;
  shortForecast: string;
  detailedForecast: string;
  icon: string;
  precipChance: number | null;
}

interface PointsRaw {
  properties: { forecast: string; forecastHourly: string; relativeLocation?: { properties: { city: string; state: string } } };
}
interface ForecastRaw {
  properties: {
    updated: string;
    periods: (Omit<ForecastPeriod, "precipChance"> & { probabilityOfPrecipitation?: { value: number | null } })[];
  };
}

export async function getForecast(lat: number, lon: number): Promise<SourceResult<{ updated: string; periods: ForecastPeriod[] }>> {
  // /points is stable for a location, so cache it for a week.
  const points = await fetchSource<PointsRaw, PointsRaw>(
    "nws-points", ATTR, `${BASE}/points/${lat.toFixed(4)},${lon.toFixed(4)}`,
    { revalidate: 604800, headers: headers(), retries: 1 }, (r) => r,
  );
  if (!points.ok || !points.data?.properties?.forecast) return { ...points, ok: false, error: points.error ?? "No forecast for this point", data: undefined } as SourceResult<never>;

  const forecastUrl = points.data.properties.forecast;
  const load = (fresh: boolean) =>
    fetchSource<ForecastRaw, { updated: string; periods: ForecastPeriod[] }>(
      "nws-forecast", ATTR, forecastUrl,
      { revalidate: 1800, headers: headers(), retries: 1, freshKey: fresh ? String(Math.floor(Date.now() / 1800_000)) : undefined },
      (r) => ({
        updated: r.properties.updated,
        periods: r.properties.periods.map((p) => ({
          name: p.name, startTime: p.startTime, endTime: p.endTime, isDaytime: p.isDaytime,
          temperature: p.temperature, temperatureUnit: p.temperatureUnit,
          windSpeed: p.windSpeed, windDirection: p.windDirection,
          shortForecast: p.shortForecast, detailedForecast: p.detailedForecast, icon: p.icon,
          precipChance: p.probabilityOfPrecipitation?.value ?? null,
        })),
      }),
    );
  // Only periods that haven't ended yet, so the forecast always starts today.
  const upcoming = (r: Awaited<ReturnType<typeof load>>) => {
    if (!r.ok || !r.data) return r;
    const now = Date.now();
    return { ...r, data: { ...r.data, periods: r.data.periods.filter((p) => new Date(p.endTime || p.startTime).getTime() > now).slice(0, 14) } };
  };
  // A cached copy can get stuck (Vercel keeps serving it when weather.gov errors on refresh,
  // and weather.gov's own CDN sometimes serves an old forecast). If it looks stale, ask again directly.
  const stale = (r: Awaited<ReturnType<typeof load>>) =>
    !r.ok || !r.data || r.data.periods.length < 6 || Date.now() - new Date(r.data.updated).getTime() > 12 * 3600_000;

  let result = upcoming(await load(false));
  if (stale(result)) {
    const fresh = upcoming(await load(true));
    if (fresh.ok && fresh.data && (!result.ok || !result.data || fresh.data.periods.length >= result.data.periods.length)) result = fresh;
  }
  if (result.ok && result.data && !result.data.periods.length) return { ...result, ok: false, error: "Forecast not available right now", data: undefined };
  return result;
}

export interface WeatherAlert {
  id: string;
  event: string;
  severity: string;
  headline: string;
  description: string;
  instruction: string | null;
  effective: string;
  expires: string;
}

interface AlertsRaw {
  features: { id: string; properties: WeatherAlert }[];
}

export async function getWeatherAlerts(lat: number, lon: number) {
  const result = await fetchSource<AlertsRaw, WeatherAlert[]>(
    "nws-alerts", ATTR, `${BASE}/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
    { revalidate: 300, headers: headers(), retries: 1 },
    (r) => r.features.map((f) => ({
      id: f.id, event: f.properties.event, severity: f.properties.severity,
      headline: f.properties.headline, description: f.properties.description,
      instruction: f.properties.instruction, effective: f.properties.effective, expires: f.properties.expires,
    })),
  );
  // Never show an alert that has already expired (a cached copy can outlive it).
  if (result.ok && result.data) result.data = result.data.filter((a) => !a.expires || new Date(a.expires).getTime() > Date.now());
  return result;
}
