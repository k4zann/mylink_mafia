"use client";

import { AppBar } from "@/components/app-bar";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <AppBar />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">
          Не удалось загрузить страницу
        </h1>
        <p className="text-muted-foreground">
          Возможно, сервис временно недоступен. Попробуйте ещё раз.
        </p>
        <Button className="h-11" onClick={() => retry()}>
          Повторить
        </Button>
      </main>
    </>
  );
}
