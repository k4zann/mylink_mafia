import { requireUser } from "@/features/auth/session";
import { Reels } from "@/features/feed/reels";

export default async function ReelsPage() {
  const user = await requireUser();
  return <Reels user={user} />;
}
