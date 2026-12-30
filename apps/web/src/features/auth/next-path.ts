/**
 * The page to open after sign-in, taken from `?next=`. Accepts only paths inside this
 * site, so a crafted link can't send the user elsewhere after they enter a password.
 */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  const base = "http://mylink.invalid";
  const url = URL.parse(next, base);
  return url?.origin === base ? url.pathname + url.search : "/";
}

export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}
