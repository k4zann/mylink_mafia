"use client";

import { ArrowRightIcon, CheckIcon, ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { type City, cityActions } from "../api";
import { CITY_COLORS, MainButton } from "../panels/look";
import { CharacterStage } from "../scene";
import {
  DiceButton,
  Identity,
  ROUND_BUTTON,
  SaveError,
  SHEET,
  TITLE,
} from "./builder-layout";
import { LookOptions } from "./look-options";
import { FIRST_DRAFT, locksOf, randomDraft, STEPS, toLook } from "./options";
import { Confetti, Pass } from "./pass";
import { useSave } from "./use-save";

const TITLES = [
  "Каким вы будете?",
  "Причёска",
  "Во что одеться?",
  "Пара деталей",
];
const HEADER_BUTTON = cn(ROUND_BUTTON, "size-12 bg-white max-sm:size-11");
const BIG = "h-14 rounded-full text-base";

/**
 * A new person makes a character in four steps and gets a pass to the city.
 * No step has to be filled in. An admin adds the person to a team later.
 */
export function Creator({
  user,
  city,
  onCreated,
}: {
  user: User;
  city: City;
  onCreated: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(FIRST_DRAFT);
  // The step after the last one is the pass.
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const locks = locksOf(undefined, city.company_awards);
  const create = useSave(async () => {
    const result = await cityActions.createCharacter(draft);
    onCreated();
    return result;
  });
  const done = step === STEPS.length;
  const busy = create.isPending || create.isSuccess;

  function go(next: number) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <div
      className={cn(
        CITY_COLORS,
        "flex min-h-dvh flex-col bg-[#eaf2fe] lg:h-dvh",
      )}
    >
      <header className="flex items-center gap-2 p-4 max-sm:justify-between max-sm:gap-1 max-sm:p-3">
        <Link
          href="/home"
          aria-label="Выйти из конструктора"
          className={HEADER_BUTTON}
        >
          <ChevronLeftIcon className="size-5" aria-hidden />
        </Link>
        {!done && (
          <ol
            aria-label="Шаги"
            className="mx-auto flex rounded-full bg-white p-1.5 max-sm:mx-0 max-sm:p-1"
          >
            {STEPS.map((name, index) => (
              <li key={name}>
                <button
                  type="button"
                  aria-current={index === step ? "step" : undefined}
                  onClick={() => go(index)}
                  className="flex h-11 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:bg-foreground aria-[current]:text-white max-sm:h-10 max-sm:px-2.5 max-sm:text-xs"
                >
                  {index < step && (
                    <CheckIcon
                      className="size-4 text-brand max-sm:hidden"
                      aria-hidden
                    />
                  )}
                  {name}
                </button>
              </li>
            ))}
          </ol>
        )}
        <DiceButton
          className={cn(HEADER_BUTTON, done && "invisible ml-auto")}
          onClick={() => setDraft(randomDraft(draft, locks))}
        />
      </header>
      {done ? (
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 pt-24 pb-10">
          <div className="absolute inset-0 rays" aria-hidden />
          <Confetti />
          <h1 ref={heading} tabIndex={-1} className="sr-only">
            Пропуск готов
          </h1>
          <Pass
            draft={draft}
            name={user.name}
            position={user.position.name}
            number={city.residents + 1}
          />
          <div className="relative mt-6 flex w-80 flex-col gap-2">
            <SaveError error={create.error} />
            <MainButton
              className={cn(BIG, "font-medium")}
              pending={busy}
              onClick={() =>
                create.mutate(undefined, {
                  onSuccess: () => router.push(`/city?person=${user.id}`),
                })
              }
            >
              Войти в город
              <ArrowRightIcon aria-hidden />
            </MainButton>
            <Button
              variant="ghost"
              className="h-12 rounded-full text-[0.9375rem] hover:bg-white/70"
              disabled={busy}
              onClick={() => go(STEPS.length - 1)}
            >
              Ещё поправить
            </Button>
          </div>
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-295 flex-1 gap-4 px-3 pb-4 sm:px-6 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div className="relative flex h-67.5 flex-col overflow-hidden rounded-[36px] lg:h-auto">
            <div className="absolute inset-0 rays" aria-hidden />
            <Identity
              name={user.name}
              position={user.position.name}
              className="relative px-5 pt-6 max-lg:hidden"
            />
            <CharacterStage
              person={toLook(draft)}
              near={step < 2}
              lively
              className="min-h-0 flex-1"
            />
          </div>
          <section
            aria-label={STEPS[step]}
            className={cn(SHEET, "flex min-h-0 flex-col")}
          >
            <div className="flex-1 space-y-6 p-5 sm:p-7 lg:min-h-0 lg:overflow-y-auto">
              <div>
                <p className="text-[0.9375rem] text-muted-foreground tabular-nums">
                  Шаг {step + 1} из {STEPS.length}
                </p>
                <h1
                  ref={heading}
                  tabIndex={-1}
                  className={cn(TITLE, "mt-1 outline-none")}
                >
                  {TITLES[step]}
                </h1>
              </div>
              <LookOptions
                part={STEPS[step]}
                draft={draft}
                locks={locks}
                onChange={setDraft}
              />
            </div>
            <div className="flex gap-2 rounded-b-[36px] bg-white p-4 max-lg:sticky max-lg:bottom-0 sm:px-7 sm:pb-6">
              {step > 0 && (
                <Button
                  variant="outline"
                  className={cn(BIG, "px-6")}
                  onClick={() => go(step - 1)}
                >
                  Назад
                </Button>
              )}
              <MainButton
                className={cn(BIG, "flex-1 font-medium")}
                onClick={() => go(step + 1)}
              >
                {step < STEPS.length - 1 ? "Дальше" : "Получить пропуск"}
                <ArrowRightIcon aria-hidden />
              </MainButton>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
