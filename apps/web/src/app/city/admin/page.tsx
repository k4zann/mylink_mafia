import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { canManageCity } from "@/features/auth/roles";
import { requireUser } from "@/features/auth/session";
import { AdminPage } from "@/features/city/admin/admin-page";

export const metadata: Metadata = { title: "Админ" };

export default async function Page() {
  const user = await requireUser("/city/admin");
  if (!canManageCity(user)) redirect("/city");
  return <AdminPage />;
}
