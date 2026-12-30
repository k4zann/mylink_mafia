import { CrownIcon } from "lucide-react";
import type { Person } from "../api";
import { Avatar } from "../avatar";
import { HIDDEN_STATUS, WORK_STATUS } from "../statuses";
import { personHref } from "./address";
import { Dot } from "./look";
import { CityLink } from "./navigation";

export const statusOf = (person: Person) =>
  person.status ? WORK_STATUS[person.status] : HIDDEN_STATUS;

/** Shown instead of a team until an admin chooses one. */
export const WAITING = "Ждёт команду";

/** A colleague in a list. Opens the person. */
export function PersonRow({
  person,
  subtitle = person.position,
  you = false,
}: {
  person: Person;
  subtitle?: string;
  you?: boolean;
}) {
  const status = statusOf(person);
  return (
    <CityLink
      href={personHref(person.id)}
      className="-mx-2 flex items-center gap-3 rounded-2xl px-2 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <Avatar person={person} className="size-10 shrink-0 rounded-full" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="truncate">{person.name}</span>
          {person.is_lead && (
            <CrownIcon
              className="size-4 shrink-0 text-muted-foreground"
              role="img"
              aria-label="Руководитель"
            />
          )}
          {you && (
            <span className="shrink-0 text-xs font-normal text-muted-foreground">
              это вы
            </span>
          )}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {subtitle}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
        <Dot color={status.color} />
        {status.label}
      </span>
    </CityLink>
  );
}
