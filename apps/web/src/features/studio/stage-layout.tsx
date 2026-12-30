import { cn } from "@/lib/utils";

/** The 9:16 screen on the left, the controls on the right; on a phone, one above the other. */
export function StageLayout({
  screen,
  controls,
  notice,
  footer,
  pinned = false,
  children,
}: {
  screen: React.ReactNode;
  /** Below the screen, such as the timeline. */
  controls?: React.ReactNode;
  notice: React.ReactNode;
  footer: React.ReactNode;
  /** Keeps the screen in view on a phone too, to see what a change does. */
  pinned?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid items-start gap-6 [--screen:min(22rem,calc((100dvh_-_20rem)*9/16))] md:grid-cols-[var(--screen)_minmax(0,1fr)] md:gap-8">
      <div
        className={cn(
          "flex flex-col gap-3 md:sticky md:top-20",
          pinned &&
            "max-md:sticky max-md:top-17 max-md:z-10 max-md:-mx-4 max-md:border-b max-md:bg-background max-md:px-4 max-md:py-2",
        )}
      >
        <div
          className={cn(
            "relative mx-auto aspect-9/16 overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10 md:h-auto md:w-full",
            pinned ? "h-[32dvh]" : "h-[45dvh]",
          )}
        >
          {screen}
        </div>
        {controls}
      </div>
      <div className="flex min-w-0 flex-col gap-6 max-md:pb-20">
        {notice}
        {children}
        {footer && (
          <div className="z-10 border-t bg-background py-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:px-4 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] md:sticky md:bottom-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ScreenMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-balance text-muted-foreground [&_svg]:size-8">
      {children}
    </div>
  );
}
