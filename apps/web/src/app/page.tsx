import { requireUser } from "@/features/auth/session";
import { FeedShell } from "@/features/feed/feed-shell";
import { FunFeed } from "@/features/feed/fun-feed";

export default async function FunPage() {
  const user = await requireUser();
  return (
    <FeedShell user={user} section="fun">
      <FunFeed />
    </FeedShell>
  );
}
