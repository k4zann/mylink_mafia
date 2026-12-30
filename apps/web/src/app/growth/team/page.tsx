import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { GradingShell } from "@/features/grading/page-shell";
import { PeopleList } from "@/features/grading/people-list";

export const metadata: Metadata = { title: "Команда" };

export default async function GrowthTeamPage() {
  const user = await requireUser("/growth/team");
  return (
    <GradingShell
      user={user}
      title="Команда"
      back={{ href: "/growth", label: "Мой грейд" }}
    >
      <PeopleList />
    </GradingShell>
  );
}
