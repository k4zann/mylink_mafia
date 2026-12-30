import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";

/** The signed-in account. Signing out loads the page again, so it never gets old. */
export const useUser = () =>
  useQuery({
    queryKey: ["user"],
    queryFn: () => unwrap(api.GET("/api/auth/me")),
    staleTime: Number.POSITIVE_INFINITY,
  });
