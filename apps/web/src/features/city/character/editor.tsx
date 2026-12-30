"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { type City, cityActions, type Me, useCityAction } from "../api";
import { StatusSharing } from "../growth/status-sharing";
import { CharacterStage } from "../scene";
import { DiceButton, Identity, SHEET, TITLE } from "./builder-layout";
import { LookOptions } from "./look-options";
import {
  type Draft,
  locksOf,
  randomDraft,
  STEPS,
  toDraft,
  toLook,
} from "./options";

/** Changes the look of a character. Every choice is saved at once. */
export function Editor({ me, city }: { me: Me; city: City }) {
  const { person } = me;
  const [part, setPart] = useState<(typeof STEPS)[number]>(STEPS[0]);
  const save = useCityAction(cityActions.changeAppearance, { quiet: true });
  // The character changes at once; an error changes it back.
  const [next, setNext] = useState<Draft | null>(null);
  const draft = next ?? toDraft(person);
  const locks = locksOf(me.clothes, city.company_awards);
  const team = city.teams.find(({ id }) => id === person.team_id);

  function change(changed: Draft) {
    setNext(changed);
    save.mutate(changed, { onError: () => setNext(null) });
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section
        aria-label="Мой персонаж"
        className="relative overflow-hidden rounded-[36px] bg-[#eaf2fe] lg:sticky lg:top-22"
      >
        <div className="absolute inset-0 rays" aria-hidden />
        <CharacterStage
          person={toLook(draft)}
          near={STEPS.indexOf(part) < 2}
          lively
          className="h-67.5 lg:h-[min(460px,calc(100dvh-390px))]"
        />
        <Identity
          name={person.name}
          position={team ? `${person.position}, ${team.name}` : person.position}
          className="relative p-5"
        />
        <div className="relative flex justify-center pb-6">
          <Link
            href={`/city?person=${person.id}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 rounded-full bg-white px-6 text-[0.9375rem]",
            )}
          >
            Найти себя в городе
          </Link>
        </div>
      </section>
      <div className="grid min-w-0 gap-3">
        <section aria-label="Внешность" className={cn(SHEET, "p-5 sm:p-7")}>
          <div className="flex items-center justify-between">
            <h1 className={TITLE}>Внешность</h1>
            <DiceButton
              className="size-12 bg-muted"
              onClick={() => change(randomDraft(draft, locks))}
            />
          </div>
          <Tabs
            value={part}
            onValueChange={(value) => setPart(value)}
            className="mt-5"
          >
            <TabsList className="h-12! w-full rounded-full p-1">
              {STEPS.map((name) => (
                <TabsTrigger
                  key={name}
                  value={name}
                  className="h-full rounded-full text-[0.9375rem] data-active:bg-foreground data-active:text-white data-active:hover:text-white"
                >
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="mt-6 space-y-6">
            <LookOptions
              part={part}
              draft={draft}
              locks={locks}
              onChange={change}
            />
          </div>
        </section>
        <StatusSharing shares={me.shares_status} />
      </div>
    </div>
  );
}
