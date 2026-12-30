import { CheckIcon, LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { keysOf } from "./options";

const LEGEND = "text-[0.9375rem] text-muted-foreground";

/** Round colours to choose one from. */
export function Swatches<Key extends string>({
  legend,
  options,
  value,
  onChoose,
}: {
  legend: string;
  /** The colours with their names for screen readers. */
  options: Record<Key, string>;
  value: Key;
  onChoose: (key: Key) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={LEGEND}>{legend}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2.5">
        {keysOf(options).map((key) => (
          <button
            key={key}
            type="button"
            aria-label={options[key]}
            aria-pressed={key === value}
            title={options[key]}
            onClick={() => onChoose(key)}
            className="size-12 rounded-full inset-ring inset-ring-[#0b1220]/8 outline-offset-3 outline-brand focus-visible:outline-3 focus-visible:outline-ring aria-pressed:outline-3 aria-pressed:outline-brand"
            style={{ backgroundColor: key }}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** Pictures to choose from: one of them, or several with `chosen` as a list. */
export function Tiles<Key extends string>({
  legend,
  options,
  chosen,
  locks = {},
  picture,
  onChoose,
}: {
  legend: string;
  options: Record<Key, string>;
  chosen: Key | Key[];
  /** Why a tile cannot be chosen yet. */
  locks?: Partial<Record<Key, string>>;
  /** The character with this option on. */
  picture: (key: Key) => React.ReactNode;
  onChoose: (key: Key) => void;
}) {
  const isChosen = (key: Key) =>
    Array.isArray(chosen) ? chosen.includes(key) : key === chosen;
  return (
    <fieldset className="min-w-0">
      <legend className={LEGEND}>{legend}</legend>
      <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {keysOf(options).map((key) => {
          const lock = locks[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isChosen(key)}
              disabled={lock !== undefined}
              onClick={() => onChoose(key)}
              className="relative flex flex-col items-center rounded-[26px] bg-muted p-2 pb-3 text-center text-[13px] leading-tight font-medium outline-none enabled:hover:bg-[#e4ebf5] focus-visible:ring-3 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-white aria-pressed:enabled:hover:bg-foreground"
            >
              <span
                className={cn(
                  "block size-19",
                  lock !== undefined && "opacity-35 grayscale",
                )}
              >
                {picture(key)}
              </span>
              {options[key]}
              {lock !== undefined && (
                <>
                  <LockIcon
                    className="absolute top-2.5 right-2.5 size-4 text-muted-foreground"
                    aria-hidden
                  />
                  <span className="mt-0.5 text-[11px] font-normal text-pretty text-muted-foreground">
                    {lock}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** One radio button drawn as its content, with an outline and a tick when chosen. */
export function Choice({
  name,
  label,
  checked,
  onChoose,
  className,
  children,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChoose: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "relative block cursor-pointer transition-[background-color,box-shadow] hover:inset-ring-2 hover:inset-ring-[#c3cfe0] has-checked:inset-ring-2 has-checked:inset-ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring motion-reduce:transition-none",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        aria-label={label}
        checked={checked}
        onChange={onChoose}
        className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[inherit] outline-none"
      />
      {children}
      <span
        className="pointer-events-none absolute -top-1 -right-1 grid size-5 scale-0 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card transition-transform peer-checked:scale-100 motion-reduce:transition-none"
        aria-hidden
      >
        <CheckIcon className="size-3" strokeWidth={3} />
      </span>
    </label>
  );
}
