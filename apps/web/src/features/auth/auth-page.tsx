import Link from "next/link";
import { AppBar } from "@/components/app-bar";

export function AuthPage({
  title,
  linkText,
  linkLabel,
  linkHref,
  children,
}: {
  title: string;
  linkText: string;
  linkLabel: string;
  linkHref: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <AppBar />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
        <p className="text-sm text-muted-foreground">
          {linkText}{" "}
          <Link
            href={linkHref}
            className="inline-block py-2 text-foreground underline underline-offset-4"
          >
            {linkLabel}
          </Link>
        </p>
      </main>
    </>
  );
}
