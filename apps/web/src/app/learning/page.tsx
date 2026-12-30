import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { FeedShell } from "@/features/feed/feed-shell";
import { LearningFeed } from "@/features/feed/learning-feed";

export const metadata: Metadata = { title: "Обучение" };

export default async function LearningPage() {
  const user = await requireUser("/learning");
  return (
    <FeedShell user={user} section="learning">
      <LearningFeed />
    </FeedShell>
  );
}
