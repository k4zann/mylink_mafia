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
  const asked = (await searchParams).next;
  const next = safeNextPath(asked);
  await redirectIfSignedIn(next);
  return (
    <AuthPage
      title="Регистрация"
      linkText="Уже есть аккаунт?"
      linkLabel="Войти"
      linkHref={withNext("/login", next)}
    >
      {/* New people start with a character, unless they were on their way somewhere. */}
      <RegisterForm next={asked === undefined ? "/city/character" : next} />
    </AuthPage>
  );
}
