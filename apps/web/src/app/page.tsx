import { AppHeader } from "@/components/app-header";
import { requireUser } from "@/features/auth/session";
import { EmptyFeed } from "@/features/feed/empty-feed";

export default async function HomePage() {
  const user = await requireUser();
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <h1 className="text-xl font-semibold">Лента</h1>
        <EmptyFeed />
      </main>
    </>
  );
}
