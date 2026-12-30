import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The light grey page with bluish greys, as on the home page and in MyCity. */
const COLORS =
  "[--background:#f4f6fb] [--foreground:#0b1220] [--card-foreground:#0b1220] [--primary:#0b1220] [--muted:#edf2f8] [--accent:#edf2f8] [--secondary:#edf2f8] [--muted-foreground:#566178] [--border:#e1e8f1] [--input:#d3dce9] text-foreground";

export function GreyPage({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(COLORS, "min-h-dvh flex-1 bg-background")}>
      {children}
    </div>
  );
}

/** A white rounded card. */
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

/** Added to a button to make it a pill. */
export const PILL = "h-11 rounded-full px-5";
/** Added to the `brand` button. White on brand is faint, so the text is bold. */
export const MAIN_BUTTON = cn(PILL, "text-[0.9375rem] font-bold text-white");

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href}
      className="-ml-1 flex h-11 items-center gap-2 self-start rounded-full px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
    >
      <ArrowLeftIcon className="size-4" aria-hidden />
      {children}
    </Link>
  );
}

/** An amount of links, the coins grading shares with MyCity. */
export function Links({
  amount,
  className,
}: {
  amount: number | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 font-medium tabular-nums",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 16"
        className="h-[0.7em] w-auto"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        aria-hidden="true"
      >
        <circle cx="8.5" cy="8" r="6" />
        <circle cx="15.5" cy="8" r="6" />
      </svg>
      {amount}
      <span className="sr-only"> линков</span>
    </span>
  );
}

/** The bar towards the next grade. */
export function Bar({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label: string;
}) {
  return (
    <progress
      className="h-2.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand"
      value={done}
      max={total || 1}
      aria-label={label}
    />
  );
}

export const READY_BADGE =
  "rounded-full bg-[#e3f5ea] px-2.5 py-1 text-xs font-medium text-[#0d6b39]";
export const WAITING_BADGE =
  "rounded-full bg-[#fdeee0] px-2.5 py-1 text-xs font-medium text-[#8f4a00]";
export const PLAIN_BADGE =
  "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground";
