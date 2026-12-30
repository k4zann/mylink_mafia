import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** MyCity is cooler than the rest of MyLink: near-black pills and bluish greys. */
export const CITY_COLORS =
  "[--foreground:#0b1220] [--card-foreground:#0b1220] [--popover-foreground:#0b1220] [--primary:#0b1220] [--muted:#edf2f8] [--accent:#edf2f8] [--secondary:#edf2f8] [--muted-foreground:#566178] [--border:#e1e8f1] [--input:#d3dce9] text-foreground";

/** A white card floating over the city. */
export const FLOATING = cn(
  CITY_COLORS,
  "bg-card/95 shadow-[0_8px_32px_-8px_rgb(30_52_110/0.22)] backdrop-blur-xl",
);

export const POPOVER = cn(
  FLOATING,
  "gap-0 rounded-3xl bg-card p-0 ring-0 motion-reduce:animate-none",
);

/** The main button of a panel. White on brand is faint, so the text is large and bold. */
export const MAIN_BUTTON = cn(
  buttonVariants({ variant: "brand" }),
  "h-11 w-full rounded-full px-5 text-base font-bold text-white",
);

export function MainButton({
  pending = false,
  className,
  children,
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pending?: boolean }) {
  return (
    <Button
      variant="brand"
      className={cn(MAIN_BUTTON, className)}
      disabled={disabled || pending}
      {...props}
    >
      {pending && <Spinner aria-hidden />}
      {children}
    </Button>
  );
}

export function RoundIcon({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full bg-brand text-white",
        className,
      )}
    >
      <Icon className="size-1/2" aria-hidden />
    </span>
  );
}

export function Dot({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}

export function Bar({
  value,
  label,
  className,
}: {
  /** From 0 to 1. */
  value: number;
  label: string;
  className?: string;
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-1.5 overflow-hidden rounded-full bg-[#d8e2ee]",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-brand transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** Classes that turn the shared tabs into the city's white pill on grey. */
export const SEGMENTS =
  "w-full rounded-full p-1 group-data-horizontal/tabs:h-11";
export const SEGMENT =
  "h-full rounded-full text-[0.9375rem] text-muted-foreground";
