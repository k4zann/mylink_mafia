import { useEffect } from "react";

/** Frees the graphics memory of something made by hand when it is no longer used. */
export function useDisposed(resource: { dispose: () => void }) {
  useEffect(() => () => resource.dispose(), [resource]);
}
