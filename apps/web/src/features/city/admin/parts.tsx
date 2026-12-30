import type { LucideIcon } from "lucide-react";
import { type ComponentProps, useId } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Panel, PanelTitle } from "../home/parts";
import { MainButton } from "../panels/look";

/** A panel with a title. It can take focus when the row that had it is gone. */
export function Section({
  icon,
  title,
  count = 0,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Panel>, "title"> & {
  icon: LucideIcon;
  title: string;
  /** How many things wait for the admin here. */
  count?: number;
}) {
  const id = useId();
  return (
    <Panel
      tabIndex={-1}
      aria-labelledby={id}
      className={cn(
        "scroll-mt-32 outline-none sm:p-6 lg:scroll-mt-24",
        className,
      )}
      {...props}
    >
      <PanelTitle icon={icon} id={id}>
        {title}
        {count > 0 && (
          <span className="grid h-6 min-w-6 place-items-center rounded-full bg-primary px-1.5 text-sm text-primary-foreground tabular-nums">
            {count}
          </span>
        )}
      </PanelTitle>
      {children}
    </Panel>
  );
}

/** Rows of a section. A wide section takes both columns and shows two rows side by side. */
export const listOf = (wide: boolean) =>
  cn("grid gap-x-10 gap-y-1", wide && "lg:grid-cols-2");

/** One calm line under the title: a hint, or that there is nothing to do. */
export function Note({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "mt-3 text-sm text-pretty text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Keeps focus while the action runs, so a keyboard user does not lose the place. */
export function ActionButton({
  className,
  ...props
}: ComponentProps<typeof MainButton>) {
  return (
    <MainButton
      focusableWhenDisabled
      className={cn(
        "w-auto text-[0.9375rem] data-disabled:pointer-events-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** Rounder and taller than the shared fields, like the rest of MyCity. */
export const FIELD =
  "rounded-2xl px-4 text-base md:text-[0.9375rem] aria-invalid:ring-0";

export function FieldError({
  id,
  children,
}: {
  id: string;
  children?: string;
}) {
  return (
    <p id={id} role="alert" className="text-sm text-destructive empty:hidden">
      {children}
    </p>
  );
}

/** A labelled text field that shows how much of the limit is used. */
export function TextField({
  label,
  value,
  max,
  error,
  multiline = false,
  onChange,
  ...props
}: {
  label: string;
  value: string;
  max: number;
  error?: string;
  multiline?: boolean;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  ref?: React.Ref<HTMLInputElement & HTMLTextAreaElement>;
}) {
  const id = useId();
  const field = {
    id,
    value,
    maxLength: max,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": `${id}-count ${id}-error`,
    onChange: (event: { target: { value: string } }) =>
      onChange(event.target.value),
  };
  const { required, ...rest } = props;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span
          id={`${id}-count`}
          className="shrink-0 text-muted-foreground tabular-nums"
        >
          {value.length} из {max}
        </span>
      </div>
      {multiline ? (
        <Textarea
          {...field}
          {...rest}
          aria-required={required}
          className={cn(FIELD, "min-h-24 py-3")}
        />
      ) : (
        <Input
          {...field}
          {...rest}
          aria-required={required}
          className={cn(FIELD, "h-11")}
        />
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

/** Moves focus on when the button that had it left the page together with its row. */
export function restoreFocus(find: () => HTMLElement | null | undefined) {
  setTimeout(() => {
    if (document.activeElement === document.body) find()?.focus();
  }, 50);
}
