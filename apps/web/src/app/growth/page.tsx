import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { MyProgress } from "@/features/grading/my-progress";
import { GradingShell } from "@/features/grading/page-shell";

export const metadata: Metadata = { title: "Мой грейд" };

export default async function GrowthPage() {
  const user = await requireUser("/growth");
  return (
    <GradingShell
      user={user}
      title="Мой грейд"
      back={{ href: "/home", label: "Главная" }}
    >
      <MyProgress admin={user.role === "admin"} />
    </GradingShell>
  );
}
