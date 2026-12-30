import { useSyncExternalStore } from "react";

// Tailwind's `lg`: from here on panels stand at the side instead of the bottom.
const QUERY = "(min-width: 64rem)";

function subscribe(listener: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export const useWide = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => true,
  );
