import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { Reels } from "@/features/feed/reels";

export const metadata: Metadata = { title: "Видео" };

/** The same page as `/`, opened on the Learning tab. */
export default async function LearningPage() {
  const user = await requireUser("/learning");
  return <Reels user={user} />;
}
