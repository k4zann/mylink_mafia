import Link from "next/link";
import { LogoutButton } from "@/features/auth/logout-button";
import { canOpenStudio } from "@/features/auth/roles";
import type { User } from "@/features/auth/session";

const linkClass =
  "inline-flex h-11 items-center underline-offset-4 hover:underline";

export function AppHeader({ user }: { user: User }) {
  return (
    <header className="border-b">
      <div className="mx-auto w-full max-w-3xl px-4 pt-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-medium break-words">{user.name}</p>
            <p className="text-sm break-words text-muted-foreground">
              {user.position.name}
            </p>
          </div>
          <LogoutButton />
        </div>
        <nav className="flex gap-5 text-sm" aria-label="Разделы">
          <Link href="/" className={linkClass}>
            Лента
          </Link>
          {canOpenStudio(user) && (
            <Link href="/studio" className={linkClass}>
              Студия
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
