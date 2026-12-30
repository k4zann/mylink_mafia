import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { keysOf } from "./options";

/** A question with its current answer in words, so that the answer is not only a colour. */
export function ChoiceGroup({
  legend,
  value,
  children,
}: {
  legend: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-[0.9375rem] font-medium">
        {legend}
        <span className="ml-2 font-normal text-muted-foreground" aria-hidden>
          {value}
        </span>
      </legend>
      {children}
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

export function Swatches<Key extends string>({
  legend,
  name,
  options,
  value,
  paint = (key) => key,
  onChoose,
}: {
  legend: string;
  name: string;
  options: Record<Key, string>;
  value: Key;
  /** The CSS colour of an option. */
  paint?: (key: Key) => string;
  onChoose: (key: Key) => void;
}) {
  return (
    <ChoiceGroup legend={legend} value={options[value]}>
      <div className="flex flex-wrap gap-1 sm:gap-3">
        {keysOf(options).map((key) => (
          <Choice
            key={key}
            name={name}
            label={options[key]}
            checked={key === value}
            onChoose={() => onChoose(key)}
            className="size-11 rounded-full p-1.5"
          >
            <span
              className="block size-full rounded-full inset-ring inset-ring-black/10"
              style={{ backgroundColor: paint(key) }}
            />
          </Choice>
        ))}
      </div>
    </ChoiceGroup>
  );
}
