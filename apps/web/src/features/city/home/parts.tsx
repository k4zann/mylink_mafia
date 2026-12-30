import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { CITY_COLORS } from "../panels/look";

/** Added to the `brand` button. White on brand is faint, so the text is bold. */
export const MAIN_BUTTON = "rounded-full text-[0.9375rem] font-bold text-white";

/** The home page keeps MyLink's own plain look: black text and flat white cards. */
export const SHELL =
  "bg-[#f2f4f8] text-sm/5 text-[#0e0e0e] [--foreground:#0e0e0e] [--card-foreground:#0e0e0e] [--muted-foreground:#757575] [--border:#ebebeb]";

/** A white card of the home page. */
export const CARD = "min-w-0 rounded-2xl bg-white";

/** The title of a card of the home page. */
export const HEADING = "text-base/[22px] font-semibold";

/** The light grey page behind white cards. The colours also reach the parts inside. */
export function GreyPage({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={cn(
        CITY_COLORS,
        "min-h-dvh flex-1 bg-background [--background:#f4f6fb]",
      )}
    >
      {children}
    </div>
  );
}

export function Panel({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("min-w-0 rounded-3xl bg-card p-4 sm:p-5", className)}
      {...props}
    />
  );
}

export function PanelTitle({
  icon: Icon,
  children,
  id,
}: {
  icon: LucideIcon;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <h2 id={id} className="flex items-center gap-3 font-semibold">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-[#0072d1]">
        <Icon className="size-5" aria-hidden />
      </span>
      {children}
    </h2>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <Panel className={cn("flex gap-4 overflow-hidden", className)} aria-hidden>
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-3 pt-1">
        <Skeleton className="h-4 w-1/2 rounded-full" />
        <Skeleton className="h-4 w-1/3 rounded-full" />
      </div>
    </Panel>
  );
}

/** The place of a page that could not load. */
export function LoadError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <Panel
      role="alert"
      className="flex flex-col items-center gap-2 py-14 text-center text-balance sm:py-14"
    >
      <h2 className="text-lg font-semibold">Не удалось загрузить данные</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {errorMessage(error)}
      </p>
      <Button
        className="mt-3 h-11 rounded-full px-6"
        disabled={retrying}
        onClick={onRetry}
      >
        Повторить
      </Button>
    </Panel>
  );
}
