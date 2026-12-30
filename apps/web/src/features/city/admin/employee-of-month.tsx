import { TrophyIcon } from "lucide-react";
import { useRef, useState } from "react";
import { type City, cityActions, type Person, useCityAction } from "../api";
import { Avatar } from "../avatar";
import { ActionButton, Note, restoreFocus, Section, TextField } from "./parts";
import { PersonPicker } from "./person-picker";

export function EmployeeOfMonth({
  city,
  canName,
}: {
  city: City;
  canName: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  return (
    <Section ref={section} icon={TrophyIcon} title="Сотрудник месяца">
      {canName ? (
        <NameForm
          city={city}
          onNamed={() => restoreFocus(() => section.current)}
        />
      ) : (
        <Named city={city} />
      )}
    </Section>
  );
}

function Named({ city }: { city: City }) {
  const named = city.employee_of_month;
  const person = city.people.find(({ id }) => id === named?.person_id);
  return (
    <>
      {named && person && (
        <div className="mt-4 rounded-2xl bg-muted p-4">
          <div className="flex items-center gap-4">
            <Avatar person={person} className="size-16 rounded-full" />
            <div className="min-w-0">
              <p className="text-lg leading-snug font-semibold wrap-anywhere">
                {person.name}
              </p>
              <p className="text-sm text-muted-foreground">{person.position}</p>
            </div>
          </div>
          <p className="mt-3 text-pretty wrap-anywhere">{named.reason}</p>
        </div>
      )}
      <Note>
        {named ? `Выбор за ${named.month} сделан. ` : "Выбор уже сделан. "}
        Следующего можно назвать в новом месяце.
      </Note>
    </>
  );
}

function NameForm({ city, onNamed }: { city: City; onNamed: () => void }) {
  const [person, setPerson] = useState<Person | null>(null);
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false);
  const personInput = useRef<HTMLInputElement>(null);
  const reasonInput = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const name = useCityAction(cityActions.nameEmployeeOfMonth);

  function submit(event: React.SubmitEvent) {
    event.preventDefault();
    if (name.isPending) return;
    setChecked(true);
    if (!person) return personInput.current?.focus();
    if (!reason.trim()) return reasonInput.current?.focus();
    name
      .mutateAsync({ person_id: person.id, reason: reason.trim() })
      .then(onNamed, () => {});
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mt-3 flex flex-1 flex-col gap-4"
    >
      <p className="text-sm text-pretty text-muted-foreground">
        Один человек в месяц. Он получит награду и золотой пиджак.
      </p>
      <PersonPicker
        city={city}
        person={person}
        inputRef={personInput}
        error={checked && !person ? "Выберите человека" : undefined}
        onChoose={setPerson}
      />
      <TextField
        label="За что"
        ref={reasonInput}
        value={reason}
        max={200}
        multiline
        required
        placeholder="Эти слова прочитает вся компания"
        error={checked && !reason.trim() ? "Напишите, за что" : undefined}
        onChange={setReason}
      />
      <ActionButton
        type="submit"
        pending={name.isPending}
        className="mt-auto self-start max-sm:w-full"
      >
        Назначить
      </ActionButton>
    </form>
  );
}
