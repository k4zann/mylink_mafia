import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { positionsQuery } from "@/features/feed/queries";

/** Who a lesson is for. An empty value means everyone. */
export function PositionField({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const positions = useQuery(positionsQuery);
  return (
    <Field data-invalid={positions.isLoadingError} className={className}>
      <FieldLabel htmlFor="position" className="sr-only">
        Должность
      </FieldLabel>
      <NativeSelect
        id="position"
        className="w-full [&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <NativeSelectOption value="">Для всех должностей</NativeSelectOption>
        {positions.data?.map((position) => (
          <NativeSelectOption key={position.id} value={position.id}>
            {position.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {positions.isLoadingError && (
        <>
          <FieldError>Не удалось загрузить список должностей.</FieldError>
          <Button
            variant="outline"
            className="h-11 text-foreground"
            onClick={() => positions.refetch()}
          >
            Повторить
          </Button>
        </>
      )}
    </Field>
  );
}
