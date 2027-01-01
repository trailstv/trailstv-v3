import "server-only";
import type { SourceResult } from "../types";

interface Opts {
  /** Seconds Next.js / Vercel Data Cache keeps the upstream response. */
  revalidate: number;
  headers?: Record<string, string>;
  timeoutMs?: number;
  /**
   * Ask the upstream API again instead of reusing a stale cached copy. Changes the cache key
   * (Next.js keys its data cache on headers too) while keeping the page cacheable: a "no-store"
   * fetch here would turn static pages dynamic at runtime and fail them.
   */
  freshKey?: string;
  /** Extra attempts after an error or timeout (e.g. weather.gov's frequent brief 500/503s). */
  retries?: number;
}

/**
 * Fetch JSON with caching, a timeout, and a uniform result envelope so one
 * flaky government API never takes down the whole conditions panel.
 */
export async function fetchSource<Raw, Out>(
  source: string,
  attribution: string,
  url: string,
  opts: Opts,
  transform: (raw: Raw) => Out,
): Promise<SourceResult<Out>> {
  const fetchedAt = new Date().toISOString();
  let lastError = "";
  for (let attempt = 0; attempt <= (opts.retries ?? 0); attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 600 * attempt));
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", ...opts.headers, ...(opts.freshKey ? { "X-TrailsTV-Refresh": opts.freshKey } : {}) },
        next: { revalidate: opts.revalidate, tags: [source] },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Raw;
      return { source, ok: true, fetchedAt, attribution, data: transform(raw) };
    } catch (e) {
      lastError = (e as Error).message;
    }
  }
  return { source, ok: false, fetchedAt, attribution, error: lastError };
}

export function missingKey<T>(source: string, attribution: string, key: string): SourceResult<T> {
  return {
    source,
    ok: false,
    fetchedAt: new Date().toISOString(),
    attribution,
    error: `${key} not configured`,
  };
}
