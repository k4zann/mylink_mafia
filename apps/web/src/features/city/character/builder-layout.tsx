import { ShuffleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type { Person } from "../api";
import { Panel } from "../home/parts";
import { CharacterStage } from "../scene";

export const COLUMNS =
  "grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]";

/**
 * As tall as the column beside it, so that the sticky card inside can end where that column ends.
 * On a phone it is not there: the card sticks to the whole page.
 */
export const StickyColumn = ({ children }: { children: React.ReactNode }) => (
  <div className="max-lg:contents lg:self-stretch">{children}</div>
);

/**
 * The live character. On a phone it stays in view above the choices, and the strip
 * over it hides them as they scroll under the header.
 */
export function StageCard({
  person,
  position,
  children,
}: {
  person: Pick<Person, "name" | "appearance" | "look">;
  position: string;
  /** Buttons under the character. */
  children?: React.ReactNode;
}) {
  return (
    <StickyColumn>
      <Panel
        aria-label="Ваш персонаж"
        className="relative z-10 flex flex-col p-3 lg:min-h-[min(100%,calc(100dvh-7rem))] max-lg:shadow-[0_8px_24px_-16px_rgb(30_52_110/0.35)] sm:p-7 lg:sticky lg:top-22 max-lg:[@media(min-height:44rem)]:sticky max-lg:[@media(min-height:44rem)]:top-31 max-lg:before:absolute max-lg:before:inset-x-0 max-lg:before:bottom-full max-lg:before:h-32 max-lg:before:bg-background"
      >
        <div className="max-lg:hidden">
          <p className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere">
            {person.name}
          </p>
          <p className="mt-1 text-muted-foreground">{position}</p>
        </div>
        <CharacterStage
          person={person}
          className="h-44 sm:h-60 lg:my-4 lg:h-auto lg:min-h-[clamp(16rem,calc(100dvh-23rem),30rem)] lg:flex-1"
        />
        {children}
      </Panel>
    </StickyColumn>
  );
}

/** The choices with a bar at the bottom that is always in view. */
export function ChoicesCard({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <Panel className="flex flex-col p-0 sm:p-0 lg:self-stretch">
      <div className="flex-1 p-4 pb-5 sm:p-7">{children}</div>
      <div className="sticky bottom-0 z-10 rounded-b-3xl border-t bg-card px-4 py-3 sm:px-7 sm:py-4">
        {footer}
      </div>
    </Panel>
  );
}

export function SaveError({ error }: { error: unknown }) {
  return (
    <div role="alert">
      {error ? (
        <p className="mb-3 rounded-2xl bg-[#fdeaea] px-4 py-2.5 text-sm font-medium text-[#b3201b]">
          {errorMessage(error)}
        </p>
      ) : null}
    </div>
  );
}

export function SecondaryButton({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="secondary"
      className={cn("h-12 rounded-full px-5 text-[0.9375rem]", className)}
      {...props}
    />
  );
}

/** Under the character, or in the corner of its card on a phone. */
export function ShuffleButton({ onClick }: { onClick: () => void }) {
  return (
    <SecondaryButton
      className="w-full max-lg:absolute max-lg:right-3 max-lg:bottom-3 max-lg:size-12 max-lg:p-0"
      onClick={onClick}
    >
      <ShuffleIcon className="size-5" aria-hidden />
      <span className="max-lg:sr-only">Случайный образ</span>
    </SecondaryButton>
  );
}
