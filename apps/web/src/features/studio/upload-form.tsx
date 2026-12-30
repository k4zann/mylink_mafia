"use client";

import { useQuery } from "@tanstack/react-query";
import { UploadIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  type FieldErrors,
  FormError,
  TextField,
  validateForm,
} from "@/features/auth/form";
import type { User } from "@/features/auth/session";
import { topicsQuery } from "@/features/feed/queries";
import type { Job } from "./jobs";
import { PositionField } from "./position-field";
import { useUploadVideo } from "./queries";

const MAX_MEGABYTES = 300; // the API has the same limit

/** Experts upload only lessons for their own position, so they have nothing to choose. */
export function UploadForm({
  isAdmin,
  ownPosition,
}: {
  isAdmin: boolean;
  ownPosition: User["position"];
}) {
  const [section, setSection] = useState<Job["section"]>(
    isAdmin ? "fun" : "learning",
  );
  const [positionId, setPositionId] = useState("");
  const [file, setFile] = useState<File>();
  const [errors, setErrors] = useState<FieldErrors>({});
  const form = useRef<HTMLFormElement>(null);
  const learning = section === "learning";
  const topics = useQuery({ ...topicsQuery, enabled: learning });
  const upload = useUploadVideo();
  const busy = upload.isPending;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateForm(event.currentTarget);
    if (!file) invalid.file = "Выберите видео.";
    else if (file.size > MAX_MEGABYTES * 1024 * 1024)
      invalid.file = `Файл больше ${MAX_MEGABYTES} МБ.`;
    setErrors(invalid);
    if (!file || Object.keys(invalid).length > 0) return;
    const fields = new FormData(event.currentTarget);
    const position = isAdmin ? positionId : ownPosition.id;
    upload.mutate(
      {
        file,
        section,
        title: String(fields.get("title")).trim(),
        topic: String(fields.get("topic") ?? "").trim(),
        position_id: learning && position ? Number(position) : null,
      },
      {
        onSuccess: () => {
          form.current?.reset();
          setFile(undefined);
        },
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Новое видео</h2>
        </CardTitle>
        <CardDescription>
          {isAdmin
            ? "Сотрудники увидят его сразу после публикации."
            : `Урок сразу увидят сотрудники с должностью «${ownPosition.name}».`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={form}
          noValidate
          onSubmit={submit}
          className="grid items-start gap-6 md:grid-cols-[14rem_minmax(0,1fr)]"
        >
          <div className="flex flex-col gap-2">
            <FilePicker
              file={file}
              disabled={busy}
              invalid={!!errors.file}
              onPick={(picked) => {
                setFile(picked);
                setErrors(({ file: _, ...others }) => others);
                upload.reset();
              }}
            />
            <FieldError id="file-error">{errors.file}</FieldError>
          </div>
          <FieldGroup className="gap-4">
            <FormError error={upload.error} />
            {upload.isSuccess && (
              <Alert role="status">
                <AlertDescription>
                  Видео опубликовано.{" "}
                  <Link href={`/videos/${upload.data.id}`}>Посмотреть</Link>
                </AlertDescription>
              </Alert>
            )}
            {isAdmin && (
              <div className="flex flex-col gap-3 sm:flex-row">
                <ToggleGroup
                  aria-label="Раздел"
                  variant="choice"
                  spacing={1}
                  className="max-sm:w-full"
                  disabled={busy}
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
              </div>
            )}
            <TextField
              label="Название"
              name="title"
              required
              maxLength={200}
              readOnly={busy}
              error={errors.title}
            />
            {learning && (
              <>
                <TextField
                  label="Тема"
                  name="topic"
                  required
                  maxLength={100}
                  readOnly={busy}
                  list="topics"
                  autoComplete="off"
                  placeholder="Например: общение"
                  error={errors.topic}
                />
                <datalist id="topics">
                  {topics.data?.map((topic) => (
                    <option key={topic} value={topic} />
                  ))}
                </datalist>
              </>
            )}
            <Button
              type="submit"
              variant="brand"
              className="h-11 sm:self-start sm:px-6"
              disabled={busy}
            >
              {busy ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <UploadIcon data-icon="inline-start" aria-hidden />
              )}
              {busy ? "Загружаем…" : "Опубликовать"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

/** The input covers the whole area, so a file can also be dropped on it. */
function FilePicker({
  file,
  disabled,
  invalid,
  onPick,
}: {
  file?: File;
  disabled: boolean;
  invalid: boolean;
  onPick: (file: File) => void;
}) {
  const [preview, setPreview] = useState<string>();

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => {
      setPreview(undefined);
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="relative mx-auto flex aspect-9/16 w-44 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-input bg-muted text-center text-sm text-muted-foreground focus-within:ring-3 focus-within:ring-ring/50 hover:border-foreground/40 has-aria-invalid:border-destructive md:w-full">
      <UploadIcon className="size-6" aria-hidden />
      <span className="px-4 font-medium wrap-anywhere text-foreground">
        {file?.name ?? "Выберите видео"}
      </span>
      {!file && (
        <span className="px-4 text-xs text-balance">
          Лучше вертикальное. До 3 минут и {MAX_MEGABYTES} МБ
        </span>
      )}
      {preview && (
        <video
          key={preview}
          src={preview}
          className="absolute inset-0 size-full object-contain"
          muted
          autoPlay
          loop
          playsInline
          // Some browsers can't play a phone's format. The name stays visible then.
          onError={() => setPreview(undefined)}
        />
      )}
      <input
        type="file"
        accept="video/*,.mov,.mkv"
        className="absolute inset-0 size-full cursor-pointer text-transparent opacity-0"
        aria-label={file ? `Видео: ${file.name}. Заменить` : "Выберите видео"}
        aria-invalid={invalid}
        aria-describedby={invalid ? "file-error" : undefined}
        disabled={disabled}
        onChange={(event) => {
          const [picked] = event.target.files ?? [];
          if (picked) onPick(picked);
          // Lets the same file be chosen again.
          event.target.value = "";
        }}
      />
    </div>
  );
}
