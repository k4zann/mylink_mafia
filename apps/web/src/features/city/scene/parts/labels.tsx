import { Cake, Medal } from "lucide-react";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import type { Person } from "../../api";
import { WORK_STATUS } from "../../statuses";
import { cellCenter, OFFICE, PLACES, placeCenter, TEAM_CELLS } from "../layout";
import type { LabelEntry, Runtime } from "../runtime";
import type {
  CitySceneProps,
  PlaceKey,
  SceneMarker,
  TeamLabel,
} from "../types";

const PLACE_NAMES: Record<PlaceKey, string> = {
  square: "Площадь",
  cafe: "Кафе",
  park: "Парк",
  homes: "Дома",
  lake: "Озеро",
  parking: "Парковка",
  new_district: "Новый район",
};

/** Heights over the ground at which the places' names stand. */
const PLACE_HEIGHTS: Record<PlaceKey, number> = {
  square: 3.4,
  cafe: 4.3,
  park: 3.2,
  homes: 3.0,
  lake: 2.6,
  parking: 3.2,
  new_district: 4.4,
};

const MARKERS: Record<
  SceneMarker["icon"],
  { Icon: typeof Cake; colors: string }
> = {
  birthday: { Icon: Cake, colors: "bg-[#e5484d] text-white" },
  anniversary: { Icon: Medal, colors: "bg-[#ffc93d] text-[#0d1428]" },
};

/** Names of people and places appear at this many pixels per unit. */
const NEAR = 21;
/** In an open office there are few people, so their names appear earlier. */
const NEAR_OFFICE = 14;

type Data = Pick<
  CitySceneProps,
  | "teams"
  | "people"
  | "labels"
  | "markers"
  | "companyAwards"
  | "residents"
  | "residentsGoal"
  | "viewerId"
  | "onSelectTeam"
  | "onSelectPerson"
  | "onSelectPlace"
  | "onSelectMarker"
>;

const describe = (label: TeamLabel) =>
  [label.title, label.overline, label.note].filter(Boolean).join(", ");

const firstName = (person: Person) => person.name.split(" ")[0];

function placeName(
  place: PlaceKey,
  { companyAwards, residents, residentsGoal }: Data,
) {
  const growing =
    place === "new_district" && !companyAwards.includes("fifty_people");
  return growing
    ? `${PLACE_NAMES[place]} ${residents} из ${residentsGoal}`
    : PLACE_NAMES[place];
}

export function Labels({
  runtime,
  layer,
  focusedTeamId,
  focusedPersonId,
  ...data
}: Data & {
  runtime: Runtime;
  layer: RefObject<HTMLDivElement | null>;
  focusedTeamId: number | null;
  focusedPersonId: number | null;
}) {
  const { teams, people, labels, markers = [], viewerId } = data;
  const isNear = () => runtime.view.scale < 1 / NEAR;

  return (
    <div
      ref={layer}
      className="group/labels pointer-events-none absolute inset-0 overflow-clip"
    >
      {teams.map((team) => {
        const label = labels[team.id];
        const cell = TEAM_CELLS[team.key];
        if (!label || !cell) return null;
        const { x, z } = cellCenter(cell);
        return (
          <Floating
            key={team.id}
            runtime={runtime}
            id={`team ${team.id}`}
            anchor={(target) => {
              const open = runtime.openness.get(team.key) ?? 0;
              const roof = runtime.roofs.get(team.key) ?? 6;
              // Over an open office the label moves to the corner of its walls.
              target.x = x - open * OFFICE * 0.75;
              target.y = roof + (3 - roof) * open;
              target.z = z - open * OFFICE * 0.75;
              return true;
            }}
            aria-label={describe(label)}
            onClick={() => data.onSelectTeam?.(team.id)}
            className={cn(
              "rounded-2xl px-3 py-1.5 text-left leading-tight shadow-[0_4px_14px_rgba(62,84,150,0.22)] group-data-[far]/labels:rounded-lg group-data-[far]/labels:px-1.5 group-data-[far]/labels:py-0.5",
              label.own
                ? "bg-[#008eff] text-white"
                : focusedTeamId === team.id
                  ? "bg-[#0d1428] text-white"
                  : "bg-white/95 text-[#0d1428]",
            )}
          >
            <TeamText label={label} dark={focusedTeamId === team.id} />
          </Floating>
        );
      })}

      {markers.map((marker) => {
        const team = teams.find(({ id }) => id === marker.teamId);
        const cell = TEAM_CELLS[team?.key ?? ""];
        if (!team || !cell) return null;
        const { x, z } = cellCenter(cell);
        const { Icon, colors } = MARKERS[marker.icon];
        const neighbours = markers.filter(
          ({ teamId }) => teamId === marker.teamId,
        );
        return (
          <Floating
            key={marker.key}
            runtime={runtime}
            id={`marker ${marker.key}`}
            shift={neighbours.indexOf(marker) - (neighbours.length - 1) / 2}
            anchor={(target) => {
              const open = runtime.openness.get(team.key) ?? 0;
              const roof = runtime.roofs.get(team.key) ?? 6;
              // A little higher than the team's label, which then pushes it up.
              // In an open office it moves to the right corner of the walls.
              target.x = x + open * OFFICE;
              target.y = roof + 0.1 + (2.7 - roof) * open;
              target.z = z - open * OFFICE;
              return true;
            }}
            aria-label={marker.label}
            title={marker.label}
            onClick={() => data.onSelectMarker?.(marker.key)}
            className={cn(
              "grid size-10 place-items-center rounded-full shadow-[0_6px_16px_rgba(20,32,80,0.3)] outline-2 outline-white group-data-[far]/labels:size-7",
              colors,
            )}
          >
            <Icon
              className="size-5 group-data-[far]/labels:size-4"
              aria-hidden="true"
            />
          </Floating>
        );
      })}

      {PLACES.map((place) => {
        const { x, z } = placeCenter(place);
        const always = place === "new_district";
        const height =
          always && data.companyAwards.includes("fifty_people")
            ? 9.4
            : PLACE_HEIGHTS[place];
        return (
          <Floating
            key={place}
            runtime={runtime}
            id={`place ${place}`}
            rank={always ? 1 : 4}
            anchor={(target) => {
              target.x = x;
              target.y = height;
              target.z = z;
              return always || isNear();
            }}
            onClick={() => data.onSelectPlace?.(place)}
            className="rounded-full bg-[#4d5f8f]/85 px-3 py-1 font-medium text-white text-xs shadow-sm group-data-[far]/labels:px-2 group-data-[far]/labels:text-[10px]"
          >
            {placeName(place, data)}
          </Floating>
        );
      })}

      {people.map((person) => {
        const isViewer = person.id === viewerId;
        const isFocused = person.id === focusedPersonId;
        return (
          <Floating
            key={person.id}
            runtime={runtime}
            id={`person ${person.id}`}
            rank={isFocused ? 1 : isViewer ? 2 : 3}
            guardsFace={isFocused}
            anchor={(target) => {
              const walker = runtime.walkers.get(person.id);
              if (!walker || walker.size < 0.5) return false;
              const near = walker.office ? NEAR_OFFICE : NEAR;
              if (!isFocused && runtime.view.scale > 1 / near) return false;
              target.x = walker.x;
              // Over a party hat, too.
              target.y =
                walker.y + (person.occasion === "birthday" ? 2.4 : 2.05);
              target.z = walker.z;
              return true;
            }}
            aria-label={personName(person, isViewer)}
            onClick={() => data.onSelectPerson?.(person.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium text-xs shadow-[0_2px_8px_rgba(62,84,150,0.2)]",
              isViewer
                ? "z-10 bg-[#008eff] text-white"
                : "bg-white/95 text-[#0d1428]",
            )}
          >
            {person.status && (
              <Dot color={WORK_STATUS[person.status].color} ringed={isViewer} />
            )}
            {isViewer ? "Вы" : firstName(person)}
          </Floating>
        );
      })}
    </div>
  );
}

const personName = (person: Person, isViewer: boolean) =>
  [
    isViewer ? `Вы, ${person.name}` : person.name,
    person.status && WORK_STATUS[person.status].label,
  ]
    .filter(Boolean)
    .join(", ");

function Dot({ color, ringed }: { color: string; ringed?: boolean }) {
  return (
    <span
      className={cn(
        "size-2 shrink-0 rounded-full",
        ringed && "outline-2 outline-white",
      )}
      style={{ backgroundColor: color }}
    />
  );
}

function TeamText({ label, dark }: { label: TeamLabel; dark: boolean }) {
  const onColor = label.own || dark;
  return (
    <>
      {label.overline && (
        <span
          className={cn(
            "block text-[11px] group-data-[far]/labels:hidden",
            onColor ? "text-white/85" : "text-[#5b6b92]",
          )}
        >
          {label.overline}
        </span>
      )}
      <span className="flex items-center gap-1.5 font-semibold text-[13px] group-data-[far]/labels:gap-1 group-data-[far]/labels:text-[11px]">
        {label.color && <Dot color={label.color} ringed={onColor} />}
        {label.title}
      </span>
      {label.note && (
        <span
          className={cn(
            "block text-[11px] group-data-[far]/labels:hidden",
            onColor ? "text-white/90" : "text-[#5b6b92]",
          )}
        >
          {label.note}
        </span>
      )}
    </>
  );
}

/** A button that `LabelLayout` keeps over a point of the city. */
function Floating({
  runtime,
  id,
  anchor,
  rank = 0,
  shift = 0,
  guardsFace = false,
  className,
  ...props
}: ComponentProps<"button"> & {
  runtime: Runtime;
  id: string;
  anchor: LabelEntry["anchor"];
  rank?: number;
  shift?: number;
  guardsFace?: boolean;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const entry = useRef<LabelEntry>(null);

  useLayoutEffect(() => {
    if (entry.current)
      Object.assign(entry.current, { anchor, rank, shift, guardsFace });
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the effect above keeps the anchor fresh
  useEffect(() => {
    const element = button.current;
    if (!element) return;
    const created: LabelEntry = {
      element,
      anchor,
      rank,
      shift,
      guardsFace,
      width: element.offsetWidth,
      height: element.offsetHeight,
      left: 0,
      top: 0,
      lift: 0,
      shown: true,
    };
    entry.current = created;
    runtime.labels.set(id, created);
    // Reading the size every frame would make the browser lay out the page again.
    const observer = new ResizeObserver(() => {
      if (!created.shown) return;
      created.width = element.offsetWidth;
      created.height = element.offsetHeight;
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      runtime.labels.delete(id);
    };
  }, [runtime, id]);

  return (
    <button
      ref={button}
      type="button"
      className={cn(
        "pointer-events-auto absolute top-0 left-0 cursor-pointer whitespace-nowrap transition-opacity duration-150 will-change-transform focus-visible:z-20 focus-visible:opacity-100! focus-visible:outline-2 focus-visible:outline-[#008eff] focus-visible:outline-offset-2 data-crowded:pointer-events-none data-crowded:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

/** The same buttons as a plain list, for browsers that cannot draw the city. */
export function LabelList({
  className,
  ...data
}: Data & { className?: string }) {
  const { teams, people, labels, markers = [], viewerId } = data;
  const visible = people.filter(
    ({ id, status }) => id === viewerId || (status && status !== "off_work"),
  );
  const row =
    "flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-[#0d1428] text-sm shadow-sm";
  return (
    <div className={cn("overflow-auto bg-[#dfe6fa] p-4", className)}>
      <ul className="mx-auto grid max-w-3xl gap-2 pt-24 pb-24 sm:grid-cols-2">
        {teams.map(
          (team) =>
            labels[team.id] && (
              <li key={team.id}>
                <button
                  type="button"
                  className={cn(row, "h-full")}
                  onClick={() => data.onSelectTeam?.(team.id)}
                >
                  <Dot color={labels[team.id].color ?? "transparent"} />
                  <span>
                    <span className="block font-semibold">
                      {labels[team.id].title}
                    </span>
                    <span className="block text-[#5b6b92] text-xs">
                      {[labels[team.id].overline, labels[team.id].note]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </span>
                </button>
              </li>
            ),
        )}
        {markers.map((marker) => (
          <li key={marker.key}>
            <button
              type="button"
              className={row}
              onClick={() => data.onSelectMarker?.(marker.key)}
            >
              {marker.label}
            </button>
          </li>
        ))}
        {PLACES.map((place) => (
          <li key={place}>
            <button
              type="button"
              className={row}
              onClick={() => data.onSelectPlace?.(place)}
            >
              {placeName(place, data)}
            </button>
          </li>
        ))}
        {visible.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              className={row}
              onClick={() => data.onSelectPerson?.(person.id)}
            >
              {person.status && (
                <Dot color={WORK_STATUS[person.status].color} />
              )}
              {personName(person, person.id === viewerId)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
