import { HeartHandshakeIcon } from "lucide-react";
import type { City, Me, Thanks, ThanksReason } from "../api";
import { Avatar } from "../avatar";
import { personHref } from "../panels/address";
import { CityLink } from "../panels/navigation";
import { formatDay } from "./dates";
import { Panel, PanelTitle } from "./parts";

const REASONS: Record<ThanksReason, string> = {
  helped: "Помощь с задачей",
  knowledge: "Знания",
  support: "Поддержка",
  great_work: "Отличная работа",
  urgent: "Помощь в срочный момент",
};

const SHOWN = 2;

/** What colleagues said lately. Only the person sees it. */
export function ThanksCard({
  city,
  me,
  className,
}: {
  city: City;
  me: Me;
  className?: string;
}) {
  return (
    <Panel aria-labelledby="thanks-title" className={className}>
      <PanelTitle id="thanks-title" icon={HeartHandshakeIcon}>
        {me.thanks.some(({ kind }) => kind === "wish")
          ? "Вам пишут коллеги"
          : "Вам сказали спасибо"}
      </PanelTitle>
      <ul className="mt-4 grid gap-4">
        {me.thanks.slice(0, SHOWN).map((thanks) => (
          <Message key={thanks.id} thanks={thanks} city={city} />
        ))}
      </ul>
    </Panel>
  );
}

function Message({ thanks, city }: { thanks: Thanks; city: City }) {
  const sender = city.people.find(({ id }) => id === thanks.from_id);
  return (
    <li className="flex gap-3.5">
      {sender && <Avatar person={sender} className="size-11 rounded-full" />}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          {sender ? (
            <CityLink
              href={personHref(sender.id)}
              className="rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
            >
              {sender.name}
            </CityLink>
          ) : (
            <span className="font-semibold">Коллега</span>
          )}
          <span className="text-sm text-muted-foreground">
            {formatDay(thanks.day)}
          </span>
        </p>
        <p className="text-sm text-[#ab2a5b]">
          {thanks.reason ? REASONS[thanks.reason] : "Поздравление"}
        </p>
        {thanks.text && (
          <p className="mt-1.5 rounded-2xl rounded-tl-md bg-muted px-3.5 py-2.5 text-sm text-pretty wrap-anywhere">
            {thanks.text}
          </p>
        )}
      </div>
    </li>
  );
}
