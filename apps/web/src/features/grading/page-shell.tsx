import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";
import { BackLink, GreyPage } from "./look";

/** The frame of every grading page: the grey page, the top bar and a way back. */
export function GradingShell({
  user,
  title,
  back,
  children,
}: {
  user: User;
  /** Omitted when the page shows its own heading. */
  title?: string;
  back: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <GreyPage>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-3 pt-2 pb-12 md:gap-4 md:px-4">
        <BackLink href={back.href}>{back.label}</BackLink>
        {title && (
          <h1 className="px-1 text-2xl font-semibold tracking-tight">
            {title}
          </h1>
        )}
        {children}
      </main>
    </GreyPage>
  );
}
