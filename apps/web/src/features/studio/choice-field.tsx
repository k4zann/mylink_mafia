import { useId } from "react";
import { Field, FieldTitle } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** One choice from a short list, all of it visible. */
export function ChoiceField<T extends string>({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <Field data-disabled={disabled}>
      <FieldTitle id={id}>{label}</FieldTitle>
      <ToggleGroup
        aria-labelledby={id}
        variant="choice"
        spacing={1}
        className="flex-wrap"
        disabled={disabled}
        value={[value]}
        // Pressing the current choice again would leave none.
        onValueChange={([next]) => next && onChange(next as T)}
      >
        {Object.entries<string>(options).map(([option, name]) => (
          <ToggleGroupItem
            key={option}
            value={option}
            className="max-md:h-11 max-md:min-w-11"
          >
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}
