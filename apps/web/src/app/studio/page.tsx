import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { canOpenStudio } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";
import { UploadForm } from "@/features/studio/upload-form";
import { VideoList } from "@/features/studio/video-list";

export const metadata: Metadata = { title: "Студия" };

export default async function StudioPage() {
  const user = await requireUser("/studio");
  if (!canOpenStudio(user)) redirect("/");
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-300 flex-1 flex-col gap-8 px-4 py-6">
        <h1 className="text-xl font-semibold">Студия</h1>
        <UploadForm
          isAdmin={user.role === "admin"}
          ownPosition={user.position}
        />
        <VideoList />
      </main>
    </>
  );
}
