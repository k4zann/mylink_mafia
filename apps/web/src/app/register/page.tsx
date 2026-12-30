import type { Metadata } from "next";
import { AuthPage } from "@/features/auth/auth-page";
import { safeNextPath, withNext } from "@/features/auth/next-path";
import { RegisterForm } from "@/features/auth/register-form";
import { redirectIfSignedIn } from "@/features/auth/session";

export const metadata: Metadata = { title: "Регистрация" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const next = safeNextPath((await searchParams).next);
  await redirectIfSignedIn(next);
  return (
    <AuthPage
      title="Регистрация"
      linkText="Уже есть аккаунт?"
      linkLabel="Войти"
      linkHref={withNext("/login", next)}
    >
      <RegisterForm next={next} />
    </AuthPage>
  );
}
