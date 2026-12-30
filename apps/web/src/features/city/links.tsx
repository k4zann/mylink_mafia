import { cn } from "@/lib/utils";

/** An amount of links, the city's coins. */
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
        "inline-flex items-center gap-1.5 font-medium tabular-nums",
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
      <span className="sr-only">линков</span>
    </span>
  );
}
