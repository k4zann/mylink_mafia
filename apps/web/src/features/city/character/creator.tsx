"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/features/auth/session";
import { type Character, cityActions } from "../api";
import { MainButton } from "../panels/look";
import {
  ChoicesCard,
  COLUMNS,
  SaveError,
  ShuffleButton,
  StageCard,
} from "./builder-layout";
import { LookFields } from "./look-fields";
import { type Draft, randomDraft } from "./options";
import { useSave } from "./use-save";

/** A new person chooses only the look. An admin adds them to a team later. */
export function Creator({
  user,
  onCreated,
}: {
  user: User;
  onCreated: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => randomDraft());
  const create = useSave(async (character: Character) => {
    const result = await cityActions.createCharacter(character);
    onCreated();
    return result;
  });
  const { color, ...appearance } = draft;
  const look = { outfit: "tshirt", accessory: "none", color };

  return (
    <div className={COLUMNS}>
      <StageCard
        person={{ name: user.name, appearance, look }}
        position={user.position.name}
      >
        <ShuffleButton onClick={() => setDraft(randomDraft(draft))} />
      </StageCard>
      <ChoicesCard
        footer={
          <>
            <SaveError error={create.error} />
            <div className="flex items-center justify-between gap-x-6 gap-y-2.5 max-sm:flex-col">
              <p className="text-sm text-pretty text-muted-foreground max-sm:text-center">
                В команду вас добавит администратор
              </p>
              <MainButton
                className="h-12 sm:w-auto sm:px-8"
                pending={create.isPending || create.isSuccess}
                onClick={() =>
                  create.mutate(
                    { appearance, color },
                    { onSuccess: () => router.push(`/city?person=${user.id}`) },
                  )
                }
              >
                Войти в город
              </MainButton>
            </div>
          </>
        }
      >
        <h1 className="text-2xl font-semibold tracking-tight">Ваш персонаж</h1>
        <p className="mt-1 mb-6 text-muted-foreground">
          Таким вас увидят коллеги в городе. Внешность можно менять.
        </p>
        <LookFields
          appearance={appearance}
          look={look}
          onAppearance={(change) => setDraft({ ...draft, ...change })}
          onShirt={(shirt) => setDraft({ ...draft, color: shirt })}
        />
      </ChoicesCard>
    </div>
  );
}
