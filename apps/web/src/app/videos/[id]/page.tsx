import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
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
      <Link
        href="/"
        className={buttonVariants({
          variant: "secondary",
          className: "absolute top-2 left-2 h-11",
        })}
      >
        <ArrowLeftIcon data-icon="inline-start" aria-hidden />
        Все видео
      </Link>
    </FeedShell>
  );
}
