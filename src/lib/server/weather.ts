import { getRedis } from "$lib/server/redis";

const URL =
  "https://api.open-meteo.com/v1/forecast?latitude=47.5&longitude=19.04&current=cloud_cover";
const KEY = "budapest_cloud_cover";
const FRESH_SECONDS = 30 * 60;
const RETRY_SECONDS = 5 * 60; // after a failure, so an outage doesn't slow every visit
const FETCH_TIMEOUT_MS = 800;
const TOTAL_TIMEOUT_MS = 1200;

type Reading = { cover: number | null };

// Saves the trip to Redis while this server instance is warm.
let memory: (Reading & { until: number }) | null = null;

async function fetchCover(): Promise<number | null> {
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!res.ok) return null;
    const cover = (await res.json())?.current?.cloud_cover;
    return typeof cover === "number" ? cover : null;
  } catch {
    return null;
  }
}

async function lookUp(): Promise<number | null> {
  const redis = getRedis();
  const cached = await redis?.get<Reading>(KEY);
  if (cached) {
    // Redis tracks the real age; re-check it every few minutes.
    memory = { cover: cached.cover, until: Date.now() + RETRY_SECONDS * 1000 };
    return cached.cover;
  }

  const cover = await fetchCover();
  const seconds = cover === null ? RETRY_SECONDS : FRESH_SECONDS;
  memory = { cover, until: Date.now() + seconds * 1000 };
  await redis?.set(KEY, { cover } satisfies Reading, { ex: seconds });
  return cover;
}

/** Cloud cover over Budapest in %, or null if unknown. Never throws or stalls the page. */
export async function getCloudCover(): Promise<number | null> {
  if (memory && memory.until > Date.now()) return memory.cover;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TOTAL_TIMEOUT_MS);
  });
  try {
    return await Promise.race([lookUp().catch(() => null), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
