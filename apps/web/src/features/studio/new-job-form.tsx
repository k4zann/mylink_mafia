"use client";

import { SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FormError } from "@/features/auth/form";
import { type Job, requestError } from "./jobs";
import { PositionField } from "./position-field";
import { useCreateJob } from "./queries";

export function NewJobForm() {
  const [section, setSection] = useState<Job["section"]>("fun");
  const [positionId, setPositionId] = useState("");
  const [request, setRequest] = useState("");
  const [error, setError] = useState<string>();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const learning = section === "learning";
  const router = useRouter();
  const create = useCreateJob();
  // Stays busy while the page of the new video opens.
  const busy = create.isPending || create.isSuccess;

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
      { onSuccess: (job) => router.push(`/studio/ai/${job.id}`) },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="new-video">О чём видео?</h2>
        </CardTitle>
        <CardDescription>
          ИИ предложит историю, а вы доведёте её до видео: картинки, анимация,
          монтаж.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={submit}>
          <FieldGroup className="gap-4">
            <FormError error={create.error} />
            <Field data-invalid={!!error}>
              <Textarea
                ref={textarea}
                id="request"
                className="max-h-60 min-h-16"
                required
                value={request}
                readOnly={busy}
                placeholder={
                  learning
                    ? "Например: как проверить кабель перед работой. Можно вставить готовую инструкцию."
                    : "Например: кофемашина в офисе снова сломалась. Можно вставить текст новости."
                }
                onChange={(event) => setRequest(event.target.value)}
                aria-labelledby="new-video"
                aria-invalid={!!error}
                aria-describedby={error ? "request-error" : undefined}
              />
              <FieldError id="request-error">{error}</FieldError>
            </Field>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <ToggleGroup
                aria-label="Раздел"
                variant="choice"
                spacing={1}
                className="max-sm:w-full"
                value={[section]}
                // Pressing the chosen section again would leave none.
                onValueChange={([value]) =>
                  value && setSection(value as Job["section"])
                }
              >
                <ToggleGroupItem value="fun" className="h-11 flex-1 sm:px-4">
                  Веселье
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="learning"
                  className="h-11 flex-1 sm:px-4"
                >
                  Обучение
                </ToggleGroupItem>
              </ToggleGroup>
              {learning && (
                <PositionField
                  className="sm:w-64"
                  value={positionId}
                  onChange={setPositionId}
                />
              )}
              <Button
                type="submit"
                variant="brand"
                className="h-11 sm:ml-auto sm:px-6"
                disabled={busy}
              >
                {busy ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <SparklesIcon data-icon="inline-start" aria-hidden />
                )}
                Придумать историю
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
