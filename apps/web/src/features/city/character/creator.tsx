"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/features/auth/session";
import { type Character, type City, cityActions } from "../api";
import { MainButton } from "../panels/look";
import {
  ChoicesCard,
  COLUMNS,
  SaveError,
  SecondaryButton,
  ShuffleButton,
  StageCard,
} from "./builder-layout";
import { LookFields } from "./look-fields";
import { type Draft, randomDraft } from "./options";
import { TeamField } from "./team-field";
import { useSave } from "./use-save";

const TEAM_STEP = "team";

/** The step is in the address, so the browser's Back button works too. */
function showStep(step: "look" | "team") {
  const query = step === "team" ? `?step=${TEAM_STEP}` : "";
  const change = step === "team" ? "pushState" : "replaceState";
  window.history[change](null, "", window.location.pathname + query);
}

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
  const choosingTeam = useSearchParams().get("step") === TEAM_STEP;
  const [draft, setDraft] = useState<Draft>(() => randomDraft());
  const [teamId, setTeamId] = useState<number | null>(null);
  const create = useSave(async (character: Character) => {
    const result = await cityActions.createCharacter(character);
    onCreated();
    return result;
  });
  const busy = create.isPending || create.isSuccess;
  const { color, ...appearance } = draft;
  const look = { outfit: "tshirt", accessory: "none", color };

  // A new step starts at its title, for eyes and for screen readers.
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(choosingTeam);
  useEffect(() => {
    if (shownStep.current === choosingTeam) return;
    shownStep.current = choosingTeam;
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [choosingTeam]);

  // After a reload the look is a new random one, so the person sees it before joining.
  useEffect(() => showStep("look"), []);

  function finish() {
    if (teamId === null) return;
    create.mutate(
      { appearance, color, team_id: teamId },
      { onSuccess: () => router.push(`/city?person=${user.id}`) },
    );
  }

  return (
    <div className={COLUMNS}>
      <StageCard
        person={{ name: user.name, appearance, look }}
        position={user.position.name}
        className={choosingTeam ? "max-lg:hidden" : undefined}
      >
        {choosingTeam ? (
          <SecondaryButton
            className="w-full"
            disabled={busy}
            onClick={() => showStep("look")}
          >
            Изменить внешность
          </SecondaryButton>
        ) : (
          <ShuffleButton onClick={() => setDraft(randomDraft(draft))} />
        )}
      </StageCard>
      <ChoicesCard
        footer={
          <>
            <SaveError error={create.error} />
            <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
              {choosingTeam ? (
                <>
                  {teamId === null && (
                    <p
                      id="team-hint"
                      className="mr-auto text-sm text-muted-foreground max-sm:w-full max-sm:text-center"
                    >
                      Выберите команду, чтобы продолжить
                    </p>
                  )}
                  <SecondaryButton
                    disabled={busy}
                    onClick={() => showStep("look")}
                  >
                    Назад
                  </SecondaryButton>
                  <MainButton
                    className="h-12 sm:w-auto sm:px-8 max-sm:flex-1"
                    pending={busy}
                    disabled={teamId === null}
                    aria-describedby={teamId === null ? "team-hint" : undefined}
                    onClick={finish}
                  >
                    Войти в город
                  </MainButton>
                </>
              ) : (
                <MainButton
                  className="h-12 sm:w-auto sm:px-8"
                  onClick={() => showStep("team")}
                >
                  Выбрать команду
                </MainButton>
              )}
            </div>
          </>
        }
      >
        <Progress step={choosingTeam ? 2 : 1} />
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight outline-none"
        >
          {choosingTeam ? "Ваша команда" : "Ваш персонаж"}
        </h1>
        <p className="mt-1 mb-6 text-muted-foreground">
          {choosingTeam
            ? "С ней вы будете собирать линки и обустраивать офис."
            : "Таким вас увидят коллеги в городе. Внешность можно менять."}
        </p>
        {choosingTeam ? (
          <TeamField city={city} teamId={teamId} onChoose={setTeamId} />
        ) : (
          <LookFields
            appearance={appearance}
            look={look}
            onAppearance={(change) => setDraft({ ...draft, ...change })}
            onShirt={(shirt) => setDraft({ ...draft, color: shirt })}
          />
        )}
      </ChoicesCard>
    </div>
  );
}

function Progress({ step }: { step: 1 | 2 }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <p className="text-sm font-medium whitespace-nowrap text-muted-foreground">
        Шаг {step} из 2
      </p>
      <span className="flex max-w-40 flex-1 gap-1.5" aria-hidden>
        <span className="h-1.5 flex-1 rounded-full bg-brand" />
        <span
          className={
            step === 2
              ? "h-1.5 flex-1 rounded-full bg-brand transition-colors motion-reduce:transition-none"
              : "h-1.5 flex-1 rounded-full bg-[#d8e2ee]"
          }
        />
      </span>
    </div>
  );
}
