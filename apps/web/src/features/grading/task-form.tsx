import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/auth/form";
import { SIZES, TYPES } from "./labels";
import { PILL } from "./look";
import type { PlanTask, TaskDraft } from "./queries";

export const EMPTY_TASK: PlanTask = {
  title: "",
  description: "",
  type: "learning",
  size: "small",
  required: false,
};

const SELECT =
  "w-full [&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm";

/** A ladder's task has no `required`: every task of a grade is required. */
export function TaskForm<T extends TaskDraft & { required?: boolean }>({
  value,
  onChange,
  onSubmit,
  onCancel,
  error,
  pending,
  submitLabel = "Добавить задачу",
  nextGrade,
}: {
  value: T;
  onChange: (value: T) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  error: unknown;
  pending: boolean;
  submitLabel?: string;
  /** Shows the choice between required and extra; null at the top grade. */
  nextGrade?: string | null;
}) {
  const id = useId();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <FieldGroup>
        <FormError error={error} />
        <Field>
          <FieldLabel htmlFor={`${id}title`}>Название</FieldLabel>
          <Input
            id={`${id}title`}
            className="h-11"
            required
            maxLength={200}
            value={value.title}
            onChange={(event) =>
              onChange({ ...value, title: event.target.value })
            }
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}description`}>
            Что считается выполнением
          </FieldLabel>
          <Textarea
            id={`${id}description`}
            maxLength={2000}
            value={value.description}
            onChange={(event) =>
              onChange({ ...value, description: event.target.value })
            }
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${id}type`}>Тип</FieldLabel>
            <NativeSelect
              id={`${id}type`}
              className={SELECT}
              value={value.type}
              onChange={(event) =>
                onChange({
                  ...value,
                  type: event.target.value as TaskDraft["type"],
                })
              }
            >
              {Object.entries(TYPES).map(([type, label]) => (
                <NativeSelectOption key={type} value={type}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}size`}>Размер</FieldLabel>
            <NativeSelect
              id={`${id}size`}
              className={SELECT}
              value={value.size}
              onChange={(event) =>
                onChange({
                  ...value,
                  size: event.target.value as TaskDraft["size"],
                })
              }
            >
              {Object.entries(SIZES).map(([size, label]) => (
                <NativeSelectOption key={size} value={size}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
        {nextGrade && (
          <Field>
            <FieldLabel htmlFor={`${id}required`}>Для чего</FieldLabel>
            <NativeSelect
              id={`${id}required`}
              className={SELECT}
              value={value.required ? "required" : "extra"}
              onChange={(event) =>
                onChange({
                  ...value,
                  required: event.target.value === "required",
                })
              }
            >
              <NativeSelectOption value="extra">
                Дополнительная: только линки
              </NativeSelectOption>
              <NativeSelectOption value="required">
                Обязательная для грейда «{nextGrade}»
              </NativeSelectOption>
            </NativeSelect>
          </Field>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className={PILL} disabled={pending}>
            {pending && <Spinner data-icon="inline-start" aria-hidden />}
            {submitLabel}
          </Button>
          {onCancel && (
            <Button
              variant="ghost"
              className={PILL}
              disabled={pending}
              onClick={onCancel}
            >
              Отмена
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  );
}
