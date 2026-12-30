import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { errorMessage, invalidFields } from "@/lib/api/errors";

export type FieldErrors = Record<string, string>;

function validityMessage(input: HTMLInputElement | HTMLSelectElement): string {
  if (input.validity.valueMissing) return "Заполните это поле.";
  if (input.validity.typeMismatch) return "Введите корректный адрес почты.";
  if (input.validity.tooShort && input instanceof HTMLInputElement)
    return `Введите не менее ${input.minLength} символов.`;
  return "Проверьте это поле.";
}

/** Applies the inputs' HTML constraints with Russian messages; browsers use their own language. */
export function validateForm(form: HTMLFormElement): FieldErrors {
  const invalid = [
    ...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      "input:invalid, select:invalid",
    ),
  ];
  invalid[0]?.focus();
  return Object.fromEntries(
    invalid.map((input) => [input.name, validityMessage(input)]),
  );
}

export function serverFieldErrors(error: unknown): FieldErrors {
  return Object.fromEntries(
    invalidFields(error).map((name) => [name, "Проверьте это поле."]),
  );
}

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>{errorMessage(error)}</AlertDescription>
    </Alert>
  );
}

export function TextField({
  label,
  name,
  error,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "id" | "name"> & {
  label: string;
  name: string;
  error?: string;
}) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        id={name}
        name={name}
        className="h-11"
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        {...props}
      />
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </Field>
  );
}
