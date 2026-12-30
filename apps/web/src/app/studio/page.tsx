import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { canOpenStudio } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";
import { JobList } from "@/features/studio/job-list";
import { NewJobForm } from "@/features/studio/new-job-form";

export const metadata: Metadata = { title: "Студия" };

export default async function StudioPage() {
  const user = await requireUser("/studio");
  if (!canOpenStudio(user)) redirect("/");
  const isAdmin = user.role === "admin";
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <h1 className="text-xl font-semibold">Студия</h1>
        {isAdmin && <NewJobForm />}
        <JobList isAdmin={isAdmin} />
      </main>
    </>
  );
}
