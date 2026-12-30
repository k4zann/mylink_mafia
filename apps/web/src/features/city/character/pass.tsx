import { Avatar } from "../avatar";
import { type Draft, toLook } from "./options";

const CONFETTI = ["#008eff", "#ffc530", "#ffffff", "#7a45d6"];

/** Flies out from the middle of the page once. */
export function Confetti() {
  return (
    <div className="motion-reduce:hidden" aria-hidden>
      {Array.from({ length: 34 }, (_, index) => {
        const angle = index * 2.4;
        const reach = 260 + ((index * 53) % 260);
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the pieces never change
            key={index}
            className="absolute top-1/2 left-1/2 h-3 w-2 rounded-full"
            style={
              {
                background: CONFETTI[index % 4],
                "--x": `${Math.cos(angle) * reach}px`,
                "--up": `${Math.sin(angle) * reach - 90}px`,
                "--down": `${Math.sin(angle) * reach + 260}px`,
                "--turn": `${index * 70}deg`,
                animation: `confetti ${2 + (index % 5) * 0.2}s ease-out 0.45s both`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/** The pass to the city, hanging on its lanyard. */
export function Pass({
  draft,
  name,
  position,
  number,
}: {
  draft: Draft;
  name: string;
  position: string;
  /** Which resident of the city the person becomes. */
  number: number;
}) {
  return (
    <section
      aria-label="Пропуск в MyCity"
      className="relative w-80 origin-[50%_-80px] animate-[pass-drop_1.1s_cubic-bezier(0.3,0.7,0.4,1)_both] rounded-[36px] bg-white p-2.5 text-center motion-reduce:animate-none"
    >
      <span
        className="absolute -top-21.5 left-1/2 h-26 w-6 -translate-x-1/2 rounded-b-md bg-brand"
        aria-hidden
      />
      <div className="relative rounded-[28px] bg-[#dcebff] pt-9">
        <span
          className="absolute top-3.5 left-1/2 h-2.5 w-16 -translate-x-1/2 rounded-full bg-white"
          aria-hidden
        />
        <Avatar
          person={{ name, ...toLook(draft) }}
          background={false}
          className="mx-auto size-49"
        />
      </div>
      <div className="px-4 pt-4 pb-3">
        <p className="text-[26px] leading-none font-medium tracking-[-0.045em] wrap-anywhere">
          {name}
        </p>
        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
          {position}
        </p>
        <p className="mt-4 flex items-center justify-between text-[13px] text-muted-foreground">
          <span className="font-semibold tracking-tight text-foreground">
            My<span className="text-brand">City</span>
          </span>
          <span className="tabular-nums">
            Житель № {String(number).padStart(3, "0")}
          </span>
        </p>
      </div>
    </section>
  );
}
