import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { AchievementsPage } from "@/features/city/achievements/achievements-page";

export const metadata: Metadata = { title: "Достижения" };

export default async function Page() {
  await requireUser("/city/achievements");
  return <AchievementsPage />;
}
