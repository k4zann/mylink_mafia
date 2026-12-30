"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import {
  type FieldErrors,
  FormError,
  serverFieldErrors,
  TextField,
  validateForm,
} from "./form";

export function LoginForm({ next }: { next: string }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const login = useMutation({
    // Returns nothing on purpose: the response contains access_token, which must
    // not end up in the query cache.
    mutationFn: async (body: components["schemas"]["LoginIn"]) => {
      await unwrap(api.POST("/api/auth/login", { body }));
    },
    // A full page load drops anything cached for the previous user.
    onSuccess: () => window.location.replace(next),
    onError: (error) => setErrors(serverFieldErrors(error)),
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateForm(event.currentTarget);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) return login.reset();
    const form = new FormData(event.currentTarget);
    login.mutate({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
  }

  return (
    // method="post" keeps the password out of the URL if the form is submitted
    // before JavaScript loads.
    <form method="post" noValidate onSubmit={submit}>
      <FieldGroup>
        <FormError error={login.error} />
        <TextField
          label="Электронная почта"
          name="email"
          type="email"
          autoComplete="username"
          required
          error={errors.email}
        />
        <TextField
          label="Пароль"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.password}
        />
        <Button
          type="submit"
          className="h-11"
          disabled={login.isPending || login.isSuccess}
        >
          {login.isPending || login.isSuccess ? "Входим…" : "Войти"}
        </Button>
      </FieldGroup>
    </form>
  );
}
