import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { canOpenStudio } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";
import { JobBoard } from "@/features/studio/job-board";
import { NewJobForm } from "@/features/studio/new-job-form";

export const metadata: Metadata = { title: "ИИ-видео" };

/** On hold, so nothing links here. It needs `mise run worker`. */
export default async function AiStudioPage() {
  const user = await requireUser("/studio/ai");
  if (!canOpenStudio(user)) redirect("/");
  const isAdmin = user.role === "admin";
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-300 flex-1 flex-col gap-8 px-4 py-6">
        <h1 className="text-xl font-semibold">ИИ-видео</h1>
        {isAdmin && <NewJobForm />}
        <JobBoard isAdmin={isAdmin} />
      </main>
    </>
  );
}
