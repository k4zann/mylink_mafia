import { ChevronDownIcon, GiftIcon } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { type Admin, type City, cityActions, useCityAction } from "../api";
import { Avatar } from "../avatar";
import { ActionButton, listOf, Note, restoreFocus, Section } from "./parts";

type Request = Admin["requests"][number];

const day = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
});

export function Requests({
  city,
  requests,
  wide,
}: {
  city: City;
  requests: Request[];
  /** Takes the whole row, with two requests side by side. */
  wide: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  // The API sends new ones first, but who asked first should get theirs first.
  const waiting = requests.filter((request) => !request.given_at).reverse();
  const given = requests.filter((request) => request.given_at);
  return (
    <Section
      ref={section}
      icon={GiftIcon}
      title="Цели к выдаче"
      count={waiting.length}
      className={wide ? "lg:col-span-2" : undefined}
    >
      {waiting.length === 0 ? (
        <Note>Сейчас выдавать нечего. Новые просьбы появятся здесь.</Note>
      ) : (
        <>
          <Note>
            Сначала передайте человеку его цель, потом отметьте здесь. Оплаты в
            приложении нет.
          </Note>
          <ul className={cn("mt-2", listOf(wide))}>
            {waiting.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 py-2"
              >
                <RequestText city={city} request={request} />
                <GiveButton
                  city={city}
                  request={request}
                  onGiven={() => restoreFocus(() => section.current)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
      {given.length > 0 && (
        <details className="group mt-3">
          <summary className="-mx-2 flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Уже выдано: {given.length}
            <ChevronDownIcon
              className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden
            />
          </summary>
          <ul className="max-h-72 overflow-y-auto">
            {given.map((request) => (
              <li key={request.id} className="flex py-1.5">
                <RequestText city={city} request={request} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </Section>
  );
}

const personOf = (city: City, request: Request) =>
  city.people.find((person) => person.id === request.person_id);

function RequestText({ city, request }: { city: City; request: Request }) {
  const person = personOf(city, request);
  return (
    <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-3">
      {person && (
        <Avatar
          person={person}
          className={
            request.given_at ? "size-9 rounded-full" : "size-11 rounded-full"
          }
        />
      )}
      <div className="min-w-0">
        <p className="leading-snug font-medium wrap-anywhere">
          {person?.name ?? "Коллега"}
        </p>
        <p className="text-sm leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">{request.name}</span>
          {request.given_at
            ? `, выдано ${day.format(new Date(request.given_at))}`
            : `, ждёт с ${day.format(new Date(request.requested_at))}`}
        </p>
      </div>
    </div>
  );
}

function GiveButton({
  city,
  request,
  onGiven,
}: {
  city: City;
  request: Request;
  onGiven: () => void;
}) {
  const give = useCityAction(cityActions.giveReward);
  if (request.person_id === city.viewer_id)
    return <p className="text-sm text-muted-foreground">Выдаст другой админ</p>;
  return (
    <ActionButton
      pending={give.isPending}
      aria-label={`Выдано: ${request.name}, ${personOf(city, request)?.name ?? "Коллега"}`}
      onClick={() => give.mutateAsync(request.id).then(onGiven, () => {})}
    >
      Выдано
    </ActionButton>
  );
}
