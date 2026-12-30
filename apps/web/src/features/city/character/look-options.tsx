import { Avatar } from "../avatar";
import { Swatches, Tiles } from "./choice";
import {
  ACCESSORIES,
  type Draft,
  FACES,
  HAIR,
  HAIR_COLORS,
  hasPantsColor,
  hasTopColor,
  type Locks,
  OUTFITS,
  PANTS,
  SCARF_COLORS,
  SKINS,
  type STEPS,
  TOPS,
  toggleAccessory,
  toLook,
} from "./options";

/** The choices of one step of the creator, or of one tab of the editor. */
export function LookOptions({
  part,
  draft,
  locks,
  onChange,
}: {
  part: (typeof STEPS)[number];
  draft: Draft;
  locks: Locks;
  onChange: (draft: Draft) => void;
}) {
  const { appearance } = draft;
  const look = (change: Partial<Draft>) => onChange({ ...draft, ...change });
  const face = (change: Partial<Draft["appearance"]>) =>
    look({ appearance: { ...appearance, ...change } });
  const picture = (changed: Draft) => (
    <Avatar
      person={{ name: "", ...toLook(changed) }}
      background={false}
      className="size-full"
    />
  );
  const withFace = (change: Partial<Draft["appearance"]>) =>
    picture({ ...draft, appearance: { ...appearance, ...change } });

  switch (part) {
    case "Лицо":
      return (
        <>
          <Swatches
            legend="Тон кожи"
            options={SKINS}
            value={appearance.skin}
            onChoose={(skin) => face({ skin })}
          />
          <Tiles
            legend="Выражение лица"
            options={FACES}
            chosen={appearance.face}
            picture={(key) => withFace({ face: key })}
            onChoose={(key) => face({ face: key })}
          />
        </>
      );
    case "Волосы":
      return (
        <>
          <Tiles
            legend="Причёска"
            options={HAIR}
            chosen={appearance.hair}
            picture={(hair) => withFace({ hair })}
            onChoose={(hair) => face({ hair })}
          />
          {appearance.hair === "scarf" ? (
            <Swatches
              legend="Цвет платка"
              options={SCARF_COLORS}
              value={appearance.scarf_color}
              onChoose={(scarf_color) => face({ scarf_color })}
            />
          ) : (
            <Swatches
              legend="Цвет волос"
              options={HAIR_COLORS}
              value={appearance.hair_color}
              onChoose={(hair_color) => face({ hair_color })}
            />
          )}
        </>
      );
    case "Одежда":
      return (
        <>
          <Tiles
            legend="Наряд"
            options={OUTFITS}
            chosen={draft.outfit}
            locks={locks}
            picture={(outfit) => picture({ ...draft, outfit })}
            onChoose={(outfit) => look({ outfit })}
          />
          {hasTopColor(draft.outfit) && (
            <Swatches
              legend="Цвет верха"
              options={TOPS}
              value={draft.color}
              onChoose={(color) => look({ color })}
            />
          )}
          {hasPantsColor(draft.outfit) && (
            <Swatches
              legend="Цвет брюк"
              options={PANTS}
              value={draft.pants}
              onChoose={(pants) => look({ pants })}
            />
          )}
        </>
      );
    case "Детали":
      return (
        <Tiles
          legend="Можно выбрать несколько"
          options={ACCESSORIES}
          chosen={draft.accessories}
          locks={locks}
          picture={(key) =>
            picture({ ...draft, accessories: toggleAccessory([], key) })
          }
          onChoose={(key) =>
            look({ accessories: toggleAccessory(draft.accessories, key) })
          }
        />
      );
  }
}
