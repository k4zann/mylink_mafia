"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { ApiError, unwrap } from "@/lib/api/errors";

export function LogoutButton() {
  const logout = useMutation({
    mutationFn: async () => {
      try {
        await unwrap(api.POST("/api/auth/logout"));
      } catch (error) {
        // 401: the session has already ended, which is what the user wants.
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
    },
    // A full page load drops anything cached for this user.
    onSuccess: () => window.location.replace("/login"),
  });

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <Button
        variant="outline"
        className="h-11"
        disabled={logout.isPending || logout.isSuccess}
        onClick={() => logout.mutate()}
      >
        Выйти
      </Button>
      {logout.isError && (
        <p
          role="alert"
          className="max-w-36 text-right text-sm text-destructive"
        >
          Не удалось выйти. Попробуйте ещё раз.
        </p>
      )}
    </div>
  );
}
