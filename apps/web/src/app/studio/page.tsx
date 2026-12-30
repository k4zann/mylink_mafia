import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { canOpenStudio } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";

export const metadata: Metadata = { title: "Студия" };

export default async function StudioPage() {
  const user = await requireUser("/studio");
  if (!canOpenStudio(user)) redirect("/");
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <h1 className="text-xl font-semibold">Студия</h1>
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Здесь пока ничего нет</EmptyTitle>
            <EmptyDescription>
              Инструменты для создания видео ещё не готовы.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    </>
  );
}
