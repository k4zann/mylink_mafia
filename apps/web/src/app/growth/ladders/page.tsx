import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { LadderPage } from "@/features/grading/ladder-page";
import { GradingShell } from "@/features/grading/page-shell";

export const metadata: Metadata = { title: "Лестницы грейдов" };

export default async function LaddersPage() {
  const user = await requireUser("/growth/ladders");
  if (user.role !== "admin") redirect("/growth");
  return (
    <GradingShell
      user={user}
      title="Лестницы грейдов"
      back={{ href: "/growth", label: "Мой грейд" }}
    >
      <LadderPage />
    </GradingShell>
  );
}
