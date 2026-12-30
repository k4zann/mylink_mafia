import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/session";
import { FeedShell } from "@/features/feed/feed-shell";
import { SingleVideo } from "@/features/feed/single-video";

export const metadata: Metadata = { title: "Видео" };

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await requireUser(`/videos/${id}`);
  return (
    <FeedShell user={user}>
      <SingleVideo id={Number(id)} />
    </FeedShell>
  );
}
