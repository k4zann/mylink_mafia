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
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (
        document.querySelector(
          "[data-slot=popover-content], [data-slot=dialog-content]",
        )
      )
        return;
      close.current();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (document.activeElement === document.body) opener.current?.focus();
    };
  }, [open]);
}
