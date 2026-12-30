import { useEffect, useRef } from "react";
import { useGoTo } from "./navigation";

/** Escape closes the panel, and focus returns to where the panel was opened from. */
export function usePanelKeys(open: boolean) {
  const goTo = useGoTo();
  const close = useRef(() => {});
  const opener = useRef<HTMLElement>(null);

  useEffect(() => {
    close.current = () => goTo("/city");
  });

  useEffect(() => {
    function remember(event: FocusEvent) {
      const target = event.target as HTMLElement;
      const inPopup = target.closest(
        "[data-city-panel], [data-slot=popover-content], [data-slot=dialog-content]",
      );
      if (!inPopup) opener.current = target;
    }
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (
        document.querySelector(
          "[data-slot=popover-content], [data-slot=dialog-content]",
        )
      )
        return;
      close.current();
    }
    // Before anything else handles the key, so that an open window is still on the page.
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (document.activeElement !== document.body) return;
      // The news opens by itself, without a button that was pressed for it.
      const target =
        opener.current ??
        document.querySelector<HTMLElement>("[data-news-button]");
      target?.focus();
    };
  }, [open]);
}
