"use client";

import type { UseMutationResult } from "@tanstack/react-query";
import { SparklesIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormError } from "@/features/auth/form";
import { SIZES, TYPES } from "./labels";
import { PILL } from "./look";
import type { TaskDraft } from "./queries";

/** Claude's ideas. They live only here: leaving the page loses them. */
export function Drafts({
  ask,
  note,
  adding,
  onAdd,
  onEdit,
}: {
  ask: UseMutationResult<TaskDraft[], Error, void>;
  note: string;
  adding: boolean;
  /** Saves the draft as it is; `done` removes it from the list. */
  onAdd: (draft: TaskDraft, done: () => void) => void;
  /** Moves the draft into the form. */
  onEdit: (draft: TaskDraft) => void;
}) {
  const [drafts, setDrafts] = useState<TaskDraft[]>([]);

  function drop(draft: TaskDraft) {
    setDrafts((all) => all.filter((item) => item !== draft));
  }

  return (
    <div className="flex flex-col gap-3">
      <FormError error={ask.error} />
      <Button
        variant="secondary"
        className={`${PILL} sm:self-start`}
        disabled={ask.isPending}
        onClick={() => ask.mutate(undefined, { onSuccess: setDrafts })}
      >
        {ask.isPending ? (
          <Spinner data-icon="inline-start" aria-hidden />
        ) : (
          <SparklesIcon data-icon="inline-start" aria-hidden />
        )}
        {ask.isPending ? "Claude думает…" : "Предложить задачи"}
      </Button>
      <p className="text-sm text-muted-foreground">{note}</p>
      <ul className="flex flex-col gap-2 empty:hidden">
        {drafts.map((draft) => (
          <li
            key={draft.title}
            className="flex flex-col gap-2 rounded-2xl border border-dashed p-4"
          >
            <h4 className="font-medium wrap-anywhere">{draft.title}</h4>
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {draft.description}
            </p>
            <p className="text-sm">
              {TYPES[draft.type]} · {SIZES[draft.size]}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                className={PILL}
                disabled={adding}
                onClick={() => onAdd(draft, () => drop(draft))}
              >
                Добавить
              </Button>
              <Button
                variant="secondary"
                className={PILL}
                onClick={() => {
                  onEdit(draft);
                  drop(draft);
                }}
              >
                Изменить
              </Button>
              <Button
                variant="ghost"
                className={PILL}
                onClick={() => drop(draft)}
              >
                Убрать
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
