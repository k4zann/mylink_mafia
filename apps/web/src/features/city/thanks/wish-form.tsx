import { useState } from "react";
import { cityActions, type Person } from "../api";
import { OwnWords, Recipient, Send, Sent, useKindness } from "./window";

type Occasion = NonNullable<Person["occasion"]>;

const TEXTS: Record<Occasion, string[]> = {
  birthday: [
    "С днём рождения! Пусть всё задуманное получится.",
    "С днём рождения! Хорошо, что вы с нами.",
    "Поздравляю! Здоровья, радости и тёплых людей рядом.",
  ],
  anniversary: [
    "С годовщиной! Здорово, что мы работаем вместе.",
    "С годовщиной! Спасибо за всё, что вы сделали.",
    "Поздравляю! Пусть впереди будет ещё больше хорошего.",
  ],
};

export function WishForm({
  person,
  occasion,
  onClose,
}: {
  person: Person;
  occasion: Occasion;
  onClose: () => void;
}) {
  // Null while the person writes their own words.
  const [ready, setReady] = useState<string | null>(TEXTS[occasion][0]);
  const [own, setOwn] = useState("");
  const wish = useKindness(cityActions.wish);
  const text = (ready ?? own).trim();

  if (wish.isSuccess)
    return <Sent person={person} title={wish.data.message} onClose={onClose} />;
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (text && !wish.isPending) wish.mutate({ to_id: person.id, text });
      }}
    >
      <Recipient person={person} title="Поздравить" />
      <fieldset className="space-y-2">
        <legend className="sr-only">Текст поздравления</legend>
        {[...TEXTS[occasion], null].map((value) => (
          <label
            key={value}
            className="flex min-h-12 cursor-pointer items-center rounded-2xl border px-4 py-2.5 leading-5 hover:bg-muted has-checked:border-primary has-checked:bg-muted has-checked:inset-ring has-checked:inset-ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="wish"
              checked={ready === value}
              onChange={() => setReady(value)}
              className="sr-only"
            />
            {value ?? "Написать своими словами"}
          </label>
        ))}
      </fieldset>
      {ready === null && (
        <OwnWords
          label="Ваше поздравление"
          value={own}
          onChange={(event) => setOwn(event.target.value)}
        />
      )}
      <Send pending={wish.isPending} disabled={!text} error={wish.error} />
    </form>
  );
}
