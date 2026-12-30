import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { HomePage } from "@/features/city/home/home-page";
import { GradingCard } from "@/features/grading/home-card";

export const metadata: Metadata = { title: "Главная" };

export default async function Page() {
  return <HomePage user={await requireUser("/home")} extra={<GradingCard />} />;
}
