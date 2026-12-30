import type { Metadata } from "next";
import { AuthPage } from "@/features/auth/auth-page";
import { LoginForm } from "@/features/auth/login-form";
import { safeNextPath, withNext } from "@/features/auth/next-path";
import { redirectIfSignedIn } from "@/features/auth/session";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNextPath((await searchParams).next);
  await redirectIfSignedIn(next);
  return (
    <AuthPage
      title="Вход"
      linkText="Нет аккаунта?"
      linkLabel="Зарегистрироваться"
      linkHref={withNext("/register", next)}
    >
      <LoginForm next={next} />
    </AuthPage>
  );
}
