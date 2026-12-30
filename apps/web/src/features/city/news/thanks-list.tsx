import type { City, Thanks, ThanksReason } from "../api";
import { Avatar } from "../avatar";
import { personHref } from "../panels/address";
import { CityLink } from "../panels/navigation";

const REASONS: Record<ThanksReason, string> = {
  helped: "Помощь с задачей",
  knowledge: "Знания",
  support: "Поддержка",
  great_work: "Отличная работа",
  urgent: "Помощь в срочный момент",
};

/** What colleagues said lately. Only the person sees it. */
export function ThanksList({ thanks, city }: { thanks: Thanks[]; city: City }) {
  return (
    <section
      aria-labelledby="received-thanks"
      className="mb-5 rounded-3xl bg-[#fff0f5] p-4"
    >
      <h3 id="received-thanks" className="font-semibold">
        {thanks.some(({ kind }) => kind === "wish")
          ? "Вам пишут коллеги"
          : "Вам сказали спасибо"}
      </h3>
      <ul className="mt-3 grid gap-3.5">
        {thanks.map((item) => (
          <Message key={item.id} thanks={item} city={city} />
        ))}
      </ul>
    </section>
  );
}

function Message({ thanks, city }: { thanks: Thanks; city: City }) {
  const sender = city.people.find(({ id }) => id === thanks.from_id);
  return (
    <li className="flex gap-3">
      {sender && <Avatar person={sender} className="size-10 rounded-full" />}
      <div className="min-w-0 flex-1 text-sm">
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
        <p className="text-[#ab2a5b]">
          {thanks.reason ? REASONS[thanks.reason] : "Поздравление"}
        </p>
        {thanks.text && (
          <p className="mt-1 leading-relaxed text-pretty wrap-anywhere">
            {thanks.text}
          </p>
        )}
      </div>
    </li>
  );
}
