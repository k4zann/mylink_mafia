"use client";

import { CheckIcon, HeartIcon, PartyPopperIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Me, Person } from "../api";
import { ThanksForm } from "./thanks-form";
import { Window } from "./window";
import { WishForm } from "./wish-form";

type Props = {
  person: Person;
  /** The signed-in person. Nothing shows for guests and for oneself. */
  me: Me | null | undefined;
  /** "row" is a small button beside a name, "panel" is a full-width one. */
  variant: "row" | "panel";
};

const SIZES = {
  row: "h-9 gap-1.5 rounded-full px-3 text-sm",
  panel: "h-11 w-full gap-2 rounded-full px-5 text-base font-bold",
};
// A finished button keeps the focus that returns from its window.
const DONE = "aria-disabled:pointer-events-none";

/** Opens a short form to thank a colleague for their work. */
export function ThanksButton({ person, me, variant }: Props) {
  const [open, setOpen] = useState(false);
  if (!me || me.person.id === person.id) return null;
  const thanked = me.thanked_today.includes(person.id);
  const done = thanked || me.thanks_left === 0;
  const row = variant === "row";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={done}
        render={
          <Button
            variant={row || done ? "secondary" : "brand"}
            focusableWhenDisabled
            aria-label={
              done
                ? undefined
                : `${row ? "Спасибо" : "Сказать спасибо"}: ${person.name}`
            }
            className={cn(SIZES[variant], DONE, !row && !done && "text-white")}
          />
        }
      >
        {thanked ? (
          <>
            <CheckIcon aria-hidden />
            {row ? "Сказали" : "Вы сказали спасибо"}
          </>
        ) : done ? (
          row ? (
            "Завтра можно снова"
          ) : (
            "Спасибо можно сказать завтра"
          )
        ) : (
          <>
            <HeartIcon aria-hidden />
            {row ? "Спасибо" : "Сказать спасибо"}
          </>
        )}
      </DialogTrigger>
      <Window>
        <ThanksForm person={person} me={me} onClose={() => setOpen(false)} />
      </Window>
    </Dialog>
  );
}

/** Congratulates a person whose `occasion` is today; afterwards says it is done. */
export function WishButton({ person, me, variant }: Props) {
  const [open, setOpen] = useState(false);
  if (!me || me.person.id === person.id || !person.occasion) return null;
  const done = me.wished_today.includes(person.id);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={done}
        render={
          <Button
            variant={done ? "secondary" : "default"}
            focusableWhenDisabled
            aria-label={done ? undefined : `Поздравить: ${person.name}`}
            className={cn(SIZES[variant], DONE)}
          />
        }
      >
        {done ? <CheckIcon aria-hidden /> : <PartyPopperIcon aria-hidden />}
        {done ? "Вы поздравили" : "Поздравить"}
      </DialogTrigger>
      <Window>
        <WishForm
          person={person}
          occasion={person.occasion}
          onClose={() => setOpen(false)}
        />
      </Window>
    </Dialog>
  );
}
