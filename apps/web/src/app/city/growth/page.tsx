import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { GrowthPage } from "@/features/city/growth/growth-page";

export const metadata: Metadata = { title: "Мой рост" };

export default async function Page() {
  await requireUser("/city/growth");
  return <GrowthPage />;
}
