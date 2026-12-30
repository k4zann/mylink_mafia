"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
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

export function RegisterForm({ next }: { next: string }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const positions = useQuery({
    queryKey: ["positions"],
    queryFn: () => unwrap(api.GET("/api/positions")),
  });
  const register = useMutation({
    // Returns nothing on purpose: the response contains access_token, which must
    // not end up in the query cache.
    mutationFn: async (body: components["schemas"]["RegisterIn"]) => {
      await unwrap(api.POST("/api/auth/register", { body }));
    },
    // A full page load drops anything cached for the previous user.
    onSuccess: () => window.location.replace(next),
    onError: (error) => setErrors(serverFieldErrors(error)),
  });

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateForm(event.currentTarget);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) return register.reset();
    const form = new FormData(event.currentTarget);
    register.mutate({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
      position_id: Number(form.get("position_id")),
    });
  }

  return (
    // method="post" keeps the password out of the URL if the form is submitted
    // before JavaScript loads.
    <form method="post" noValidate onSubmit={submit}>
      <FieldGroup>
        <FormError error={register.error} />
        <TextField
          label="Имя"
          name="name"
          autoComplete="name"
          required
          maxLength={100}
          error={errors.name}
        />
        <TextField
          label="Электронная почта"
          name="email"
          type="email"
          autoComplete="username"
          required
          error={errors.email}
        />
        <TextField
          label="Пароль (не менее 8 символов)"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          error={errors.password}
        />
        <Field data-invalid={!!errors.position_id || positions.isLoadingError}>
          <FieldLabel htmlFor="position_id">Должность</FieldLabel>
          <NativeSelect
            id="position_id"
            name="position_id"
            className="[&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm"
            autoComplete="off"
            required
            defaultValue=""
            disabled={!positions.data}
            aria-invalid={!!errors.position_id}
            aria-describedby={
              errors.position_id ? "position_id-error" : undefined
            }
          >
            <NativeSelectOption value="" disabled>
              {positions.isPending ? "Загрузка…" : "Выберите должность"}
            </NativeSelectOption>
            {positions.data?.map((position) => (
              <NativeSelectOption key={position.id} value={position.id}>
                {position.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError id="position_id-error">{errors.position_id}</FieldError>
          {positions.isLoadingError && (
            <>
              <FieldError>Не удалось загрузить список должностей.</FieldError>
              <Button
                type="button"
                variant="outline"
                className="h-11 text-foreground"
                onClick={() => positions.refetch()}
              >
                Повторить
              </Button>
            </>
          )}
        </Field>
        <Button
          type="submit"
          className="h-11"
          disabled={!positions.data || register.isPending || register.isSuccess}
        >
          {register.isPending || register.isSuccess
            ? "Создаём аккаунт…"
            : "Создать аккаунт"}
        </Button>
      </FieldGroup>
    </form>
  );
}
