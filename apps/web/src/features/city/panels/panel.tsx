"use client";

import { ChevronDownIcon, XIcon } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FLOATING } from "./look";
import { useGoTo } from "./navigation";

/** On a phone the sheet covers half of the city, so it can be lowered to its title. */
export const Sheet = createContext({
  lowered: false,
  setLowered: (_lowered: boolean) => {},
  /** Tells the page how much of the city the sheet covers. */
  measure: (_sheet: HTMLElement | null): (() => void) | undefined => undefined,
});

export function useLowerSheet() {
  const { setLowered } = useContext(Sheet);
  return () => setLowered(true);
}

/**
 * The open panel: a card on the right that leaves room for the view controls below it,
 * or a sheet from the bottom on narrow screens.
 */
export function Panel({
  icon,
  overline,
  title,
  subtitle,
  aside,
  children,
}: {
  icon?: ReactNode;
  overline?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const goTo = useGoTo();
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const { lowered, setLowered, measure } = useContext(Sheet);

  const content = useRef<HTMLDivElement>(null);

  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  // The lowered sheet hides the button that lowered it, and focus would be lost.
  useEffect(() => {
    if (!lowered || content.current?.checkVisibility()) return;
    const focused = document.activeElement;
    if (focused === document.body || content.current?.contains(focused))
      heading.current?.focus({ preventScroll: true });
  }, [lowered]);

  return (
    <section
      ref={measure}
      aria-labelledby={titleId}
      data-city-panel
      className={cn(
        FLOATING,
        "absolute z-20 flex flex-col overflow-hidden",
        "max-lg:inset-x-0 max-lg:bottom-0 max-lg:mx-auto max-lg:max-h-[56dvh] max-lg:max-w-xl max-lg:rounded-t-3xl",
        "lg:top-[84px] lg:right-4 lg:max-h-[calc(100dvh-164px)] lg:w-[376px] lg:rounded-3xl",
        "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200 motion-safe:max-lg:slide-in-from-bottom-8 motion-safe:lg:slide-in-from-right-4",
      )}
    >
      <button
        type="button"
        onClick={() => setLowered(!lowered)}
        aria-expanded={!lowered}
        className="grid h-6 shrink-0 place-items-center text-muted-foreground outline-none focus-visible:inset-ring-3 focus-visible:inset-ring-ring lg:hidden"
      >
        <ChevronDownIcon
          className={cn(
            "size-5 transition-transform motion-reduce:transition-none",
            lowered && "rotate-180",
          )}
          aria-hidden
        />
        <span className="sr-only">
          {lowered ? "Развернуть панель" : "Свернуть панель"}
        </span>
      </button>
      <header className="flex shrink-0 items-start gap-3 px-5 pb-4 lg:pt-5">
        {icon}
        <div className="min-w-0 flex-1 self-center">
          {overline && (
            <p className="text-xs text-muted-foreground">{overline}</p>
          )}
          <h2
            ref={heading}
            id={titleId}
            tabIndex={-1}
            className="text-xl leading-6 font-semibold tracking-tight wrap-break-word outline-none"
          >
            {title}
          </h2>
          {subtitle && (
            <div className="mt-0.5 text-sm text-muted-foreground">
              {subtitle}
            </div>
          )}
        </div>
        {aside && <div className="flex h-10 items-center">{aside}</div>}
        <Button
          variant="ghost"
          className="-mr-2 size-10 rounded-full"
          aria-label="Закрыть"
          onClick={() => goTo("/city")}
        >
          <XIcon className="size-5" />
        </Button>
      </header>
      <div
        ref={content}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5",
          lowered && "max-lg:hidden",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function PanelError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="space-y-3 rounded-2xl bg-muted p-4 text-sm">
      <p>Не удалось загрузить. Проверьте связь и попробуйте ещё раз.</p>
      <Button
        variant="outline"
        className="h-9 rounded-full px-4"
        onClick={onRetry}
      >
        Повторить
      </Button>
    </div>
  );
}
