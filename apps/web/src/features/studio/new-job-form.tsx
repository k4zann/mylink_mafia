"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FormError } from "@/features/auth/form";
import { positionsQuery } from "@/features/feed/queries";
import { type Job, requestError } from "./jobs";
import { useCreateJob } from "./queries";

export function NewJobForm() {
  const [section, setSection] = useState<Job["section"]>("fun");
  const [positionId, setPositionId] = useState("");
  const [request, setRequest] = useState("");
  const [error, setError] = useState<string>();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const learning = section === "learning";
  const positions = useQuery({ ...positionsQuery, enabled: learning });
  const create = useCreateJob();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = requestError(request);
    setError(invalid);
    if (invalid) {
      create.reset();
      textarea.current?.focus();
      return;
    }
    create.mutate(
      {
        section,
        request: request.trim(),
        position_id: learning && positionId ? Number(positionId) : null,
      },
      { onSuccess: () => setRequest("") },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Новое видео</h2>
        </CardTitle>
        <CardDescription>
          ИИ напишет сценарий, озвучит его и соберёт видео. Обычно это занимает
          около 4 минут.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={submit}>
          <FieldGroup>
            <FormError error={create.error} />
            <Field>
              <FieldTitle id="section-label">Раздел</FieldTitle>
              <ToggleGroup
                aria-labelledby="section-label"
                variant="outline"
                spacing={0}
                value={[section]}
                // Pressing the chosen section again would leave none.
                onValueChange={([value]) =>
                  value && setSection(value as Job["section"])
                }
              >
                <ToggleGroupItem value="fun" className="h-11 flex-1">
                  Веселье
                </ToggleGroupItem>
                <ToggleGroupItem value="learning" className="h-11 flex-1">
                  Обучение
                </ToggleGroupItem>
              </ToggleGroup>
            </Field>
            {learning && (
              <Field data-invalid={positions.isLoadingError}>
                <FieldLabel htmlFor="position">Должность</FieldLabel>
                <NativeSelect
                  id="position"
                  className="w-full [&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm"
                  value={positionId}
                  onChange={(event) => setPositionId(event.target.value)}
                >
                  <NativeSelectOption value="">Для всех</NativeSelectOption>
                  {positions.data?.map((position) => (
                    <NativeSelectOption key={position.id} value={position.id}>
                      {position.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                {positions.isLoadingError && (
                  <>
                    <FieldError>
                      Не удалось загрузить список должностей.
                    </FieldError>
                    <Button
                      variant="outline"
                      className="h-11 text-foreground"
                      onClick={() => positions.refetch()}
                    >
                      Повторить
                    </Button>
                  </>
                )}
              </Field>
            )}
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="request">Тема или исходный текст</FieldLabel>
              <Textarea
                ref={textarea}
                id="request"
                className="max-h-80 min-h-28"
                required
                value={request}
                readOnly={create.isPending}
                onChange={(event) => setRequest(event.target.value)}
                aria-invalid={!!error}
                aria-describedby={
                  error ? "request-hint request-error" : "request-hint"
                }
              />
              <FieldDescription id="request-hint">
                {learning
                  ? "Например: «Как проверить кабель перед работой». Можно вставить готовую инструкцию."
                  : "Например: «Кофемашина в офисе снова сломалась». Для новости вставьте её полный текст."}
              </FieldDescription>
              <FieldError id="request-error">{error}</FieldError>
            </Field>
            <Button type="submit" className="h-11" disabled={create.isPending}>
              {create.isPending && (
                <Spinner data-icon="inline-start" aria-hidden />
              )}
              {create.isPending ? "Отправляем…" : "Создать видео"}
            </Button>
            <p role="status" className="text-sm empty:hidden">
              {create.isSuccess && "Видео добавлено в очередь."}
            </p>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
