/** Remembers in this browser on which day of the city each viewer has closed the news. */
const closed = new Map<string, string>();

const keyOf = (viewerId: number | null) => `mycity-news-${viewerId ?? "guest"}`;

/** `now` is the city's clock. It gives local time, so its date is the city's day. */
export const cityDay = (now: string) => now.slice(0, 10);

export function wasNewsClosed(viewerId: number | null, day: string): boolean {
  const key = keyOf(viewerId);
  try {
    return (localStorage.getItem(key) ?? closed.get(key)) === day;
  } catch {
    // Storage is blocked: the news stays closed until the page is loaded again.
    return closed.get(key) === day;
  }
}

export function rememberNewsClosed(viewerId: number | null, day: string) {
  const key = keyOf(viewerId);
  closed.set(key, day);
  try {
    localStorage.setItem(key, day);
  } catch {
    // The map above remembers it.
  }
}

/** The demo starts the same day again, with its news open. */
export function forgetNewsClosed(viewerId: number | null) {
  const key = keyOf(viewerId);
  closed.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was stored.
  }
}
