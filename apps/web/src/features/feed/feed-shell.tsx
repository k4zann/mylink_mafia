import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";

/** The bar with the videos below it: edge to edge on a phone, in a frame on a wide screen. */
export function FeedShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col gap-1.5 max-md:bg-foreground md:gap-4 md:pb-4">
      <div className="*:before:hidden">
        <AppHeader user={user} />
      </div>
      <main className="dark relative mx-auto min-h-0 w-full flex-1 overflow-hidden bg-background text-foreground max-md:rounded-t-xl md:aspect-9/16 md:w-auto md:min-w-80 md:rounded-xl">
        {children}
      </main>
    </div>
  );
}
