import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import type { City, Me, Team } from "../api";
import { CityScene } from "../scene";
import { plural } from "../statuses";
import { formatClock } from "./dates";

const GLASS =
  "absolute flex h-12 items-center rounded-full bg-white/85 backdrop-blur-2xl backdrop-saturate-150";

// The picture fades into the card's colour at the edges.
const MIST =
  "linear-gradient(to bottom, #dbe5f5 0, transparent 22%), linear-gradient(to right, #dbe5f5 0, transparent 14%), linear-gradient(to left, #dbe5f5 0, transparent 14%), linear-gradient(to top, #dbe5f5 0, transparent 14%)";

/** A still picture of the real city; the whole card opens it. */
export function CityPreview({
  city,
  me,
  team,
}: {
  city: City;
  me?: Me;
  team?: Team;
}) {
  const ready = me?.team_ready_links ?? 0;
  return (
    <section
      aria-label="MyCity"
      className="group relative isolate h-[290px] overflow-hidden rounded-[28px] bg-[#d3dff2] text-[#0b1220] max-sm:h-[340px]"
    >
      <div className="absolute inset-0 -z-10" aria-hidden inert>
        <CityScene
          className="size-full"
          interactive={false}
          teams={city.teams}
          people={city.people}
          labels={{}}
          companyAwards={city.company_awards}
          residents={city.residents}
          residentsGoal={city.residents_goal}
          celebration={city.celebration}
          night={false}
          viewerId={city.viewer_id}
          focus={null}
        />
      </div>
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{ background: MIST }}
      />
      <h2
        className={`${GLASS} top-4 left-4 gap-2 pr-5 pl-2.5 text-[17px] font-semibold tracking-[-0.04em]`}
      >
        <CityMark />
        MyCity
      </h2>
      {me && team && (
        <p
          className={`${GLASS} bottom-4 left-4 gap-3 px-5 text-sm whitespace-nowrap`}
        >
          <span className="flex items-center gap-2 font-semibold tabular-nums">
            <Coin />
            {team.links}
            <span className="sr-only">линков у команды</span>
          </span>
          {me.attendance.check_in
            ? `На месте с ${formatClock(me.attendance.check_in)}`
            : "Ждём вас сегодня"}
          {ready > 0 && (
            <span className="-mr-3 rounded-full bg-[#0b1220] px-3 py-1.5 font-medium text-white tabular-nums">
              +{ready}
              <span className="max-sm:hidden">
                {plural(ready, "линк", "линка", "линков").replace(/^\d+/, "")}{" "}
                команде
              </span>
            </span>
          )}
        </p>
      )}
      <Link
        href={me ? "/city" : "/city/character"}
        aria-label={
          me ? "Войти в MyCity" : "Создать персонажа и войти в MyCity"
        }
        className="absolute inset-0 rounded-[28px] outline-none focus-visible:ring-3 focus-visible:ring-brand focus-visible:ring-inset"
      />
      <span className="pointer-events-none absolute top-4 right-4 inline-flex h-12 items-center gap-2 rounded-full bg-brand pr-4 pl-5 text-sm font-medium text-white transition-colors group-hover:bg-[#0680e0]">
        {me ? (
          "Войти в город"
        ) : (
          <>
            Создать<span className="max-sm:hidden"> персонажа</span>
          </>
        )}
        <ArrowUpRightIcon
          className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      </span>
    </section>
  );
}

function CityMark() {
  return (
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
      <circle cx="14" cy="14" r="14" fill="#0b1220" />
      <rect x="8.5" y="13" width="4.5" height="7.5" rx="1.6" fill="#fff" />
      <rect x="15" y="7.5" width="4.5" height="13" rx="1.6" fill="#38a9ff" />
    </svg>
  );
}

/** A link, the city's coin. */
export function Coin({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#f5b83d" />
      <circle cx="12" cy="12" r="8.6" fill="#ffd66b" />
      <g fill="none" stroke="#1b7fe0" strokeWidth="2">
        <circle cx="9.6" cy="12" r="3.1" />
        <circle cx="14.4" cy="12" r="3.1" />
      </g>
    </svg>
  );
}
