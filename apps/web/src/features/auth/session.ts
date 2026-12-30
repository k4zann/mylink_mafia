import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { serverApi } from "@/lib/api/server";

export type User = components["schemas"]["UserOut"];

/**
 * Asks the backend instead of checking that a cookie exists: an expired cookie
 * would otherwise bounce the user between / and /login forever.
 * Throws when the backend is unavailable, which shows app/error.tsx.
 */
async function getCurrentUser(): Promise<User | null> {
  const cookie = (await headers()).get("cookie");
  const { data, error, response } = await serverApi.GET("/api/auth/me", {
    headers: { cookie },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 401) return null;
  if (!data) throw new ApiError(response.status, error);
  return data;
}

export async function requireUser(): Promise<User> {
  return (await getCurrentUser()) ?? redirect("/login");
}

export async function redirectIfSignedIn(): Promise<void> {
  if (await getCurrentUser()) redirect("/");
}

/** For navigation only. The backend enforces the actual permissions. */
export function canOpenStudio(user: User): boolean {
  return user.role === "expert" || user.role === "admin";
}
