import { CheckIcon, MegaphoneIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { cityActions, useCityAction } from "../api";
import { ActionButton, Section, TextField } from "./parts";

const EMPTY = { title: "", text: "" };

export function CompanyNews() {
  const [draft, setDraft] = useState(EMPTY);
  const [checked, setChecked] = useState(false);
  const [published, setPublished] = useState(false);
  const titleInput = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const add = useCityAction(cityActions.addNews, { quiet: true });

  function change(part: Partial<typeof EMPTY>) {
    setDraft({ ...draft, ...part });
    setPublished(false);
  }

  function submit(event: React.SubmitEvent) {
    event.preventDefault();
    if (add.isPending) return;
    setPublished(false);
    if (!draft.title.trim()) {
      setChecked(true);
      return titleInput.current?.focus();
    }
    add.mutate(
      { title: draft.title.trim(), text: draft.text.trim() },
      {
        onSuccess: () => {
          setDraft(EMPTY);
          setChecked(false);
          setPublished(true);
        },
      },
    );
  }

  return (
    <Section icon={MegaphoneIcon} title="Новость компании">
      <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-4">
        <p className="text-sm text-pretty text-muted-foreground">
          Появится у всех в «Сегодня» сразу после публикации.
        </p>
        <TextField
          label="Заголовок"
          ref={titleInput}
          value={draft.title}
          max={100}
          required
          placeholder="Например: открыли новую кухню"
          error={
            checked && !draft.title.trim() ? "Напишите заголовок" : undefined
          }
          onChange={(title) => change({ title })}
        />
        <TextField
          label="Коротко о главном"
          value={draft.text}
          max={300}
          multiline
          placeholder="Одно или два предложения"
          onChange={(text) => change({ text })}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <ActionButton
            type="submit"
            pending={add.isPending}
            className="max-sm:w-full"
          >
            Опубликовать
          </ActionButton>
          <p role="status" className="text-sm">
            {published && (
              <span className="flex items-center gap-1.5">
                <CheckIcon className="size-4 text-[#1a7f48]" aria-hidden />
                <span>
                  Готово, новость уже в{" "}
                  <Link
                    href="/home"
                    className="rounded-sm text-[#0068c0] underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    «Сегодня»
                  </Link>
                </span>
              </span>
            )}
          </p>
        </div>
      </form>
    </Section>
  );
}
