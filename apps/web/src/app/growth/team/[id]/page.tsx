import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { GradingShell } from "@/features/grading/page-shell";
import { PersonPage } from "@/features/grading/person-page";

export const metadata: Metadata = { title: "Сотрудник" };

export default async function GrowthPersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await requireUser(`/growth/team/${id}`);
  return (
    <GradingShell user={user} back={{ href: "/growth/team", label: "Команда" }}>
      <PersonPage key={id} userId={Number(id)} admin={user.role === "admin"} />
    </GradingShell>
  );
}
