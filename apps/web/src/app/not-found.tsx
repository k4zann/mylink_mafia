import Link from "next/link";
import { AppBar } from "@/components/app-bar";

export default function NotFound() {
  return (
    <>
      <AppBar />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">
          Страница не найдена
        </h1>
        <Link href="/" className="py-2 underline underline-offset-4">
          На главную
        </Link>
      </main>
    </>
  );
}
