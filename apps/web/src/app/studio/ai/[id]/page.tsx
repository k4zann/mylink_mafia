import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { buttonVariants } from "@/components/ui/button";
import { canOpenStudio } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";
import { JobPage } from "@/features/studio/job-page";

export const metadata: Metadata = { title: "Видео в студии" };

export default async function StudioJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await requireUser(`/studio/ai/${id}`);
  if (!canOpenStudio(user)) redirect("/");
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-300 flex-1 flex-col gap-4 px-4 pt-2 pb-6">
        <Link
          href="/studio/ai"
          className={buttonVariants({
            variant: "ghost",
            className: "-ml-2.5 h-11 self-start",
          })}
        >
          <ArrowLeftIcon data-icon="inline-start" aria-hidden />
          Все видео
        </Link>
        <JobPage key={id} id={Number(id)} isAdmin={user.role === "admin"} />
      </main>
    </>
  );
}
