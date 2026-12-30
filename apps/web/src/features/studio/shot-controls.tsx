"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { ChoiceField } from "./choice-field";
import {
  ACTIONS,
  CAMERAS,
  EFFECTS,
  ENTRANCES,
  SIDES,
  SIZES,
} from "./motion-labels";
import {
  changeFigure,
  type Drawing,
  type Figure,
  LIMITS,
  type Shot,
} from "./story";

type Change = (change: Partial<Shot>) => void;

/** Everything about one shot that the animation page can show. */
export function ShotControls({
  shot,
  number,
  total,
  drawings,
  disabled,
  onChoose,
  onType,
}: {
  shot: Shot;
  number: number;
  total: number;
  drawings: Drawing[];
  disabled: boolean;
  onChoose: Change;
  onType: Change;
}) {
  const figures = drawings.filter(({ kind }) => kind === "figure");
  const unused =
    figures.find(({ id }) => !shot.figures.some((f) => f.drawing === id)) ??
    figures[0];
  return (
    <section className="flex flex-col gap-4" aria-labelledby="shot">
      <h2 id="shot" className="font-medium tabular-nums">
        Кадр {number} из {total}
      </h2>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="line">Реплика</FieldLabel>
          <Textarea
            id="line"
            className="min-h-11"
            value={shot.line}
            maxLength={LIMITS.line}
            readOnly={disabled}
            aria-invalid={!shot.line.trim()}
            aria-describedby="line-hint"
            onChange={(event) => onType({ line: event.target.value })}
          />
          <FieldDescription id="line-hint">
            Если изменить реплику, понадобится новая озвучка.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="headline">Надпись на экране</FieldLabel>
          <Input
            id="headline"
            className="h-11"
            placeholder="Без надписи"
            value={shot.headline}
            maxLength={LIMITS.headline}
            readOnly={disabled}
            onChange={(event) => onType({ headline: event.target.value })}
          />
        </Field>
        <ChoiceField
          label="Камера"
          options={CAMERAS}
          value={shot.camera}
          disabled={disabled}
          onChange={(camera) => onChoose({ camera })}
        />
        <ChoiceField
          label="Эффект"
          options={EFFECTS}
          value={shot.effect}
          disabled={disabled}
          onChange={(effect) => onChoose({ effect })}
        />
        <DrawingSelect
          id="place"
          label="Место"
          drawings={drawings.filter(({ kind }) => kind === "place")}
          value={shot.place}
          disabled={disabled}
          onChange={(place) => onChoose({ place })}
        />
      </FieldGroup>

      {shot.figures.map((figure, index) => (
        <FigureCard
          // biome-ignore lint/suspicious/noArrayIndexKey: the same drawing may appear twice
          key={index}
          id={`figure-${index}`}
          figure={figure}
          drawings={figures}
          disabled={disabled}
          onChange={(change) =>
            onChoose({ figures: changeFigure(shot, index, change) })
          }
          onRemove={() =>
            onChoose({ figures: shot.figures.filter((_, i) => i !== index) })
          }
        />
      ))}
      {!disabled && unused && shot.figures.length < LIMITS.figures && (
        <Button
          variant="outline"
          className="h-11"
          onClick={() =>
            onChoose({
              figures: [
                ...shot.figures,
                {
                  drawing: unused.id,
                  side: "right",
                  size: "medium",
                  entrance: "pop",
                  action: "breathe",
                },
              ],
            })
          }
        >
          <PlusIcon data-icon="inline-start" aria-hidden />
          Добавить в кадр героя или предмет
        </Button>
      )}
    </section>
  );
}

function FigureCard({
  id,
  figure,
  drawings,
  disabled,
  onChange,
  onRemove,
}: {
  id: string;
  figure: Figure;
  drawings: Drawing[];
  disabled: boolean;
  onChange: (change: Partial<Figure>) => void;
  onRemove: () => void;
}) {
  const name = drawings.find((d) => d.id === figure.drawing)?.name;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{name}</h3>
        </CardTitle>
        {!disabled && (
          <CardAction>
            <Button
              variant="ghost"
              size="icon"
              className="max-md:size-11"
              aria-label={`Убрать из кадра: ${name}`}
              onClick={onRemove}
            >
              <Trash2Icon />
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <FieldGroup className="gap-4">
          <DrawingSelect
            id={id}
            label="Картинка"
            drawings={drawings}
            value={figure.drawing}
            disabled={disabled}
            onChange={(drawing) => onChange({ drawing })}
          />
          <div className="flex flex-wrap gap-4 *:w-auto">
            <ChoiceField
              label="Где стоит"
              options={SIDES}
              value={figure.side}
              disabled={disabled}
              onChange={(side) => onChange({ side })}
            />
            <ChoiceField
              label="Размер"
              options={SIZES}
              value={figure.size}
              disabled={disabled}
              onChange={(size) => onChange({ size })}
            />
          </div>
          <ChoiceField
            label="Появление"
            options={ENTRANCES}
            value={figure.entrance}
            disabled={disabled}
            onChange={(entrance) => onChange({ entrance })}
          />
          <ChoiceField
            label="Движение"
            options={ACTIONS}
            value={figure.action}
            disabled={disabled}
            onChange={(action) => onChange({ action })}
          />
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function DrawingSelect({
  id,
  label,
  drawings,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  drawings: Drawing[];
  value: string;
  disabled: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <Field data-disabled={disabled}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        className="w-full [&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {drawings.map((drawing) => (
          <NativeSelectOption key={drawing.id} value={drawing.id}>
            {drawing.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
