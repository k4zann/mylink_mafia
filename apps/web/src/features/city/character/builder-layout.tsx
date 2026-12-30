import { DicesIcon, IdCardIcon } from "lucide-react";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

/**
 * As tall as the column beside it, so that the sticky card inside can end where that column ends.
 * On a phone it is not there: the card sticks to the whole page.
 */
export const StickyColumn = ({ children }: { children: React.ReactNode }) => (
  <div className="max-lg:contents lg:self-stretch">{children}</div>
);

/** A big white card of the creator and the editor. */
export const SHEET = "rounded-[36px] bg-white";

export const TITLE = "text-[30px] leading-none font-medium tracking-[-0.05em]";

/** Who the character is. The name and the position come from the account. */
export function Identity({
  name,
  position,
  className,
}: {
  name: string;
  position: string;
  className?: string;
}) {
  return (
    <div className={cn("text-center", className)}>
      <p className="text-[26px] leading-none font-medium tracking-[-0.045em] wrap-anywhere">
        {name}
      </p>
      <p className="mt-2 text-[0.9375rem] text-[#33486b]">{position}</p>
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-medium">
        <IdCardIcon className="size-4" aria-hidden />
        Из профиля MyLink
      </p>
    </div>
  );
}

export const ROUND_BUTTON =
  "flex shrink-0 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

export function DiceButton({
  className,
  onClick,
}: {
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Случайный образ"
      title="Случайный образ"
      onClick={onClick}
      className={cn(ROUND_BUTTON, className)}
    >
      <DicesIcon className="size-5" aria-hidden />
    </button>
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
