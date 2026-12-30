import type { Metadata } from "next";
import { requireUser } from "@/features/auth/session";
import { CityPage } from "@/features/city/city-page";

export const metadata: Metadata = { title: "MyCity" };

export default async function Page({ searchParams }: PageProps<"/city">) {
  const query = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([key, value]) =>
      typeof value === "string" ? [[key, value]] : [],
    ),
  ).toString();
  await requireUser(query ? `/city?${query}` : "/city");
  return <CityPage />;
}
