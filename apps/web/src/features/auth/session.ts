import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { serverApi } from "@/lib/api/server";
import { withNext } from "./next-path";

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

/** `next` is the current page, opened again after sign-in. */
export async function requireUser(next = "/"): Promise<User> {
  return (await getCurrentUser()) ?? redirect(withNext("/login", next));
}

export async function redirectIfSignedIn(next: string): Promise<void> {
  if (await getCurrentUser()) redirect(next);
}
