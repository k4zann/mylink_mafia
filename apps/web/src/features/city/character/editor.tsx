"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cityActions, type Person } from "../api";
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
import { randomDraft, toAppearance } from "./options";
import { useSave } from "./use-save";

const DONE = "/city/growth";

/** Changes the look of a character. Its clothes stay on. */
export function Editor({ person }: { person: Person }) {
  const router = useRouter();
  const [appearance, setAppearance] = useState(() =>
    toAppearance(person.appearance),
  );
  const save = useSave(cityActions.changeAppearance);
  const busy = save.isPending || save.isSuccess;

  function shuffle() {
    const { color: _, ...random } = randomDraft(appearance);
    setAppearance(random);
  }

  return (
    <div className={COLUMNS}>
      <StageCard person={{ ...person, appearance }} position={person.position}>
        <ShuffleButton onClick={shuffle} />
      </StageCard>
      <ChoicesCard
        footer={
          <>
            <SaveError error={save.error} />
            <div className="flex items-center gap-2.5 sm:justify-end">
              <SecondaryButton
                nativeButton={false}
                render={<Link href={DONE} />}
              >
                Отмена
              </SecondaryButton>
              <MainButton
                className="h-12 max-sm:flex-1 sm:w-auto sm:px-8"
                pending={busy}
                onClick={() =>
                  save.mutate(appearance, {
                    onSuccess: () => router.push(DONE),
                  })
                }
              >
                Сохранить
              </MainButton>
            </div>
          </>
        }
      >
        <h1 className="text-2xl font-semibold tracking-tight">Внешность</h1>
        <p className="mt-1 mb-6 text-muted-foreground">
          Одежду и её цвет меняют в гардеробе.
        </p>
        <LookFields
          appearance={appearance}
          look={person.look}
          onAppearance={(change) => setAppearance({ ...appearance, ...change })}
        />
      </ChoicesCard>
    </div>
  );
}
