import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Me, Person, Team } from "../api";
import { Panel } from "../home/parts";
import { Bar } from "../panels/look";
import { CharacterStage } from "../scene";

const BUTTON = cn(
  buttonVariants({ variant: "secondary" }),
  "h-11 rounded-full",
);

export function CharacterCard({
  me,
  person,
  team,
  trying,
}: {
  me: Me;
  /** The user, maybe in clothes that are only tried on. */
  person: Person;
  team?: Team;
  /** Name of the tried item that is not bought yet. */
  trying: string | null;
}) {
  return (
    <Panel aria-label="Мой персонаж" className="sm:p-7 lg:sticky lg:top-22">
      <h2 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl">
        {person.name}
      </h2>
      <p className="mt-1 text-muted-foreground">
        {person.position}
        {team && `, команда ${team.name}`}
      </p>
      <div className="relative my-3 h-60 sm:h-72 lg:h-[clamp(15rem,calc(100dvh-32rem),24rem)]">
        <CharacterStage person={person} className="size-full" />
        <p
          role="status"
          className="absolute inset-x-0 top-0 text-center text-sm"
        >
          {trying && (
            <span className="rounded-full bg-primary px-3 py-1.5 text-primary-foreground">
              Примерка: {trying}
            </span>
          )}
        </p>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p>
          <span className="block text-muted-foreground">Уровень</span>
          <span className="block text-5xl/none font-medium tabular-nums">
            {person.level}
          </span>
        </p>
        <p className="text-muted-foreground tabular-nums">
          {me.level_experience} из 100
        </p>
      </div>
      <Bar
        value={me.level_experience / 100}
        label="Опыт до следующего уровня"
        className="mt-3"
      />
      <div className="mt-6 grid gap-2">
        <Link href={`/city?person=${person.id}`} className={BUTTON}>
          Найти себя в городе
        </Link>
        <Link href="/city/character" className={BUTTON}>
          Изменить внешность
        </Link>
      </div>
    </Panel>
  );
}
