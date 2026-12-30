"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { Building2Icon, SearchIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { type City, type Person, useCity } from "../api";
import { Avatar } from "../avatar";
import type { PlaceKey } from "../scene/types";
import { TEAM_STATUS, teamReason } from "../statuses";
import { personHref, placeHref, teamHref } from "./address";
import { placeOf } from "./city-view";
import { Dot, POPOVER } from "./look";
import { useGoTo } from "./navigation";
import { statusOf, WAITING } from "./person-row";
import { PLACES } from "./places";
import { TOOL_BUTTON, toolWindowOffset } from "./tool-button";
import { useWide } from "./use-wide";

type Found = {
  href: string;
  title: string;
  subtitle: string;
  color?: string;
  person?: Person;
};
type Group = { name: string; items: Found[] };

/** Finds a team, a place or a visible person. Works without the 3D picture. */
export function CitySearch() {
  const goTo = useGoTo();
  const city = useCity().data;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  // Beside the city the window starts where the panels do.
  const wide = useWide();
  const groups = useMemo(() => (city ? searchGroups(city) : []), [city]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={button}
        className={TOOL_BUTTON}
        aria-label="Поиск"
        title="Поиск"
      >
        <SearchIcon className="size-5" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        alignOffset={() => toolWindowOffset(button.current)}
        sideOffset={wide ? 26 : 14}
        aria-label="Поиск по городу"
        className={cn(
          POPOVER,
          "max-h-[min(28rem,var(--available-height))] w-[min(23.5rem,calc(100vw-1.5rem))] overflow-hidden",
        )}
      >
        <Autocomplete.Root
          items={groups}
          itemToStringValue={(item: Found) => `${item.title} ${item.subtitle}`}
          inline
          open
          autoHighlight="always"
        >
          <div className="flex items-center gap-3 border-b px-5">
            <SearchIcon
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <Autocomplete.Input
              aria-label="Команда, место или человек"
              placeholder="Команда, место или человек"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Autocomplete.Empty className="px-5 text-muted-foreground not-empty:py-5">
            Никого не нашли. Проверьте имя или название.
          </Autocomplete.Empty>
          <Autocomplete.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 outline-none data-empty:hidden">
            {(group: Group) => (
              <Autocomplete.Group key={group.name} items={group.items}>
                <Autocomplete.GroupLabel className="px-3 pt-2 pb-1 text-sm text-muted-foreground">
                  {group.name}
                </Autocomplete.GroupLabel>
                <Autocomplete.Collection>
                  {(item: Found) => (
                    <Autocomplete.Item
                      key={item.href}
                      value={item}
                      onClick={() => {
                        setOpen(false);
                        goTo(item.href);
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 outline-none data-highlighted:bg-muted"
                    >
                      <FoundItem item={item} />
                    </Autocomplete.Item>
                  )}
                </Autocomplete.Collection>
              </Autocomplete.Group>
            )}
          </Autocomplete.List>
        </Autocomplete.Root>
      </PopoverContent>
    </Popover>
  );
}

function FoundItem({ item }: { item: Found }) {
  const place = item.href.split("place=")[1] as PlaceKey | undefined;
  const Icon = place ? PLACES[place].icon : Building2Icon;
  return (
    <>
      {item.person ? (
        <Avatar
          person={item.person}
          className="size-10 shrink-0 rounded-full"
        />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9375rem] font-medium">
          {item.title}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {item.subtitle}
        </span>
      </span>
      {item.color && <Dot color={item.color} />}
    </>
  );
}

function searchGroups(city: City): Group[] {
  const teamNames = new Map(city.teams.map((team) => [team.id, team.name]));
  return [
    {
      name: "Команды",
      items: city.teams.map((team) => ({
        href: teamHref(team.key),
        title: team.name,
        subtitle: teamReason(team) ?? team.description,
        color: TEAM_STATUS[team.status].color,
      })),
    },
    {
      name: "Люди",
      items: city.people
        .filter((person) => placeOf(person, city))
        .map((person) => ({
          href: personHref(person.id),
          title: person.name,
          subtitle: `${person.team_id === null ? WAITING : teamNames.get(person.team_id)}, ${person.position}`,
          color: statusOf(person).color,
          person,
        })),
    },
    {
      name: "Места",
      items: Object.entries(PLACES).map(([key, place]) => ({
        href: placeHref(key as PlaceKey),
        title: place.name,
        subtitle: place.about,
      })),
    },
  ];
}
