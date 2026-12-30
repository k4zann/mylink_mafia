import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { CharacterPage } from "@/features/city/character/character-page";

export const metadata: Metadata = { title: "Персонаж" };

export default async function Page() {
  return <CharacterPage user={await requireUser("/city/character")} />;
}
