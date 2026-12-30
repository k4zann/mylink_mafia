import { useEffect } from "react";

const MESSAGE = "Правки ещё не сохранены. Уйти со страницы без них?";

/** Asks before a link or closing the tab loses unsaved edits. */
export function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const leaving = new AbortController();
    const { signal } = leaving;
    window.addEventListener("beforeunload", (event) => event.preventDefault(), {
      signal,
    });
    window.addEventListener(
      "click",
      (event) => {
        const link = (event.target as Element).closest("a[href]");
        const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
        if (!link || newTab || window.confirm(MESSAGE)) return;
        event.preventDefault();
        event.stopPropagation();
      },
      // Before the click reaches the Next.js link.
      { signal, capture: true },
    );
    return () => leaving.abort();
  }, [unsaved]);
}
