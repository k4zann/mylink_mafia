import { Combobox } from "@base-ui/react/combobox";
import { SearchIcon } from "lucide-react";
import { useId, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { City, Person } from "../api";
import { Avatar } from "../avatar";
import { POPOVER } from "../panels/look";
import { FIELD, FieldError } from "./parts";

/** Finds one person by name, position or team. */
export function PersonPicker({
  city,
  person,
  error,
  inputRef,
  onChoose,
}: {
  city: City;
  person: Person | null;
  error?: string;
  inputRef: React.Ref<HTMLInputElement>;
  onChoose: (person: Person | null) => void;
}) {
  const id = useId();
  const people = useMemo(
    () => city.people.toSorted((a, b) => a.name.localeCompare(b.name, "ru")),
    [city.people],
  );
  const { contains } = Combobox.useFilter({ locale: "ru" });
  const about = (item: Person) => {
    const team = city.teams.find(({ id }) => id === item.team_id);
    return [item.position, team?.name].filter(Boolean).join(", ");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Кто
      </label>
      <Combobox.Root
        items={people}
        value={person}
        onValueChange={onChoose}
        itemToStringLabel={(item: Person) => item.name}
        isItemEqualToValue={(a: Person, b: Person) => a.id === b.id}
        filter={(item: Person, query) =>
          contains(`${item.name} ${about(item)}`, query)
        }
        autoHighlight
      >
        <Combobox.InputGroup className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 grid w-7 place-items-center">
            {person ? (
              <Avatar person={person} className="size-7 rounded-full" />
            ) : (
              <SearchIcon
                className="size-4.5 text-muted-foreground"
                aria-hidden
              />
            )}
          </span>
          <Combobox.Input
            id={id}
            ref={inputRef}
            placeholder="Имя, должность или команда"
            aria-required
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-error`}
            className={cn(
              FIELD,
              "h-11 w-full border border-input bg-transparent pl-12 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive",
            )}
          />
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={6} className="isolate z-50">
            <Combobox.Popup
              className={cn(
                POPOVER,
                "flex max-h-[min(20rem,var(--available-height))] w-(--anchor-width) flex-col overflow-hidden",
              )}
            >
              <Combobox.Empty className="px-5 text-sm text-muted-foreground not-empty:py-4">
                Никого не нашли. Проверьте имя.
              </Combobox.Empty>
              <Combobox.List className="min-h-0 overflow-y-auto overscroll-contain p-2 outline-none data-empty:hidden">
                {(item: Person) => (
                  <Combobox.Item
                    key={item.id}
                    value={item}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-1.5 outline-none data-highlighted:bg-muted"
                  >
                    <Avatar person={item} className="size-9 rounded-full" />
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9375rem] font-medium">
                        {item.name}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {about(item)}
                      </span>
                    </span>
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}
