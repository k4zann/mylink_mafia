import type { Metadata } from "next";
import { AuthPage } from "@/features/auth/auth-page";
import { RegisterForm } from "@/features/auth/register-form";
import { redirectIfSignedIn } from "@/features/auth/session";

export const metadata: Metadata = { title: "Регистрация" };

export default async function RegisterPage() {
  await redirectIfSignedIn();
  return (
    <AuthPage
      title="Регистрация"
      linkText="Уже есть аккаунт?"
      linkLabel="Войти"
      linkHref="/login"
    >
      <RegisterForm />
    </AuthPage>
  );
}
