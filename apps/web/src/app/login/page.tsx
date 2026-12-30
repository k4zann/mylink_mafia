import type { Metadata } from "next";
import { AuthPage } from "@/features/auth/auth-page";
import { LoginForm } from "@/features/auth/login-form";
import { redirectIfSignedIn } from "@/features/auth/session";

export const metadata: Metadata = { title: "Вход" };

export default async function LoginPage() {
  await redirectIfSignedIn();
  return (
    <AuthPage
      title="Вход"
      linkText="Нет аккаунта?"
      linkLabel="Зарегистрироваться"
      linkHref="/register"
    >
      <LoginForm />
    </AuthPage>
  );
}
