import { useState } from "react";
import { cityActions, type Me, type Person, type ThanksReason } from "../api";
import { OwnWords, Recipient, Send, Sent, useKindness } from "./window";

const REASONS: Record<ThanksReason, string> = {
  helped: "Помощь с задачей",
  knowledge: "Знания",
  support: "Поддержка",
  great_work: "Отличная работа",
  urgent: "Срочная помощь",
};

export function ThanksForm({
  person,
  me,
  onClose,
}: {
  person: Person;
  me: Me;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<ThanksReason | null>(null);
  const [text, setText] = useState("");
  const thank = useKindness(cityActions.thank);

  if (thank.isSuccess)
    return (
      <Sent person={person} title={thank.data.message} onClose={onClose} />
    );
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (reason && !thank.isPending)
          thank.mutate({ to_id: person.id, reason, text });
      }}
    >
      <Recipient person={person} title="Сказать спасибо" />
      <fieldset>
        <legend className="mb-2 font-medium">За что?</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(REASONS).map(([key, label]) => (
            <label
              key={key}
              className="flex h-10 cursor-pointer items-center rounded-full bg-muted px-4 font-medium select-none hover:bg-[#e1e8f1] has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="reason"
                value={key}
                checked={reason === key}
                onChange={() => setReason(key as ThanksReason)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <OwnWords
        label="Пара слов, если хочется"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p className="text-center text-muted-foreground">
        Осталось {me.thanks_left} из {me.thanks_left + me.thanked_today.length}{" "}
        на сегодня
      </p>
      <Send pending={thank.isPending} disabled={!reason} error={thank.error} />
    </form>
  );
}
