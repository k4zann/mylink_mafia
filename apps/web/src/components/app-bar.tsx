import Link from "next/link";
import { cn } from "@/lib/utils";

/** The black bar at the top of every page. Signed-out pages show only the logo. */
export function AppBar({
  wide = false,
  children,
}: {
  wide?: boolean;
  children?: React.ReactNode;
}) {
  return (
    // The strip behind the bar's top half hides text scrolling above it.
    <header
      className={cn(
        "sticky top-0 z-20 mx-auto w-full px-3 pt-3 before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-10 before:bg-background md:px-4",
        wide ? "max-w-300" : "max-w-3xl",
      )}
    >
      <div className="dark flex h-14 items-center gap-2 rounded-xl bg-background pr-1.5 pl-4 text-foreground md:gap-6">
        <Logo />
        {children}
      </div>
    </header>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="flex h-11 items-center rounded-sm text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring"
    >
      MyLink
    </Link>
  );
}
