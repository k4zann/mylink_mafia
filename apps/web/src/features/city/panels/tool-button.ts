/**
 * A window under a header button ends where the header and the panels end.
 * This is how far that is from the button.
 */
export function toolWindowOffset(button: HTMLElement | null) {
  const tools = button?.closest("[data-header-tools]");
  if (!button || !tools) return 0;
  return (
    button.getBoundingClientRect().right - tools.getBoundingClientRect().right
  );
}

/** A round button in the header. */
export const TOOL_BUTTON =
  "relative grid size-9 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring aria-expanded:bg-muted";
