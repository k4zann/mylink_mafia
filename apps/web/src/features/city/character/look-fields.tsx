import type { Appearance, Character } from "../api";
import { Avatar } from "../avatar";
import { lookColor } from "../avatar-colors";
import { Choice, ChoiceGroup, Swatches } from "./choice";
import { HAIR, HAIR_COLORS, keysOf, SHIRTS, SKINS } from "./options";

type Look = { outfit: string; accessory: string; color: string };

/** Hair, skin and, for a new character, the colour of the T-shirt. */
export function LookFields({
  appearance,
  look,
  onAppearance,
  onShirt,
}: {
  appearance: Appearance;
  look: Look;
  onAppearance: (change: Partial<Appearance>) => void;
  /** Without it the shirt is not offered: its colour is changed in the wardrobe. */
  onShirt?: (color: Character["color"]) => void;
}) {
  return (
    <div className="grid gap-6">
      <ChoiceGroup legend="Причёска" value={HAIR[appearance.hair]}>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {keysOf(HAIR).map((hair) => (
            <Choice
              key={hair}
              name="hair"
              label={HAIR[hair]}
              checked={hair === appearance.hair}
              onChoose={() => onAppearance({ hair })}
              className="rounded-2xl bg-muted px-1 pt-2 pb-1.5 sm:rounded-3xl sm:pt-3 sm:pb-2.5"
            >
              <Avatar
                person={{ name: "", appearance: { ...appearance, hair }, look }}
                background={false}
                className="mx-auto w-full max-w-22 rounded-xl"
              />
              <span className="mt-1.5 block text-center text-[0.6875rem] font-medium max-sm:tracking-tighter sm:text-sm">
                {HAIR[hair]}
              </span>
            </Choice>
          ))}
        </div>
      </ChoiceGroup>
      <Swatches
        legend="Цвет волос"
        name="hair_color"
        options={HAIR_COLORS}
        value={appearance.hair_color}
        onChoose={(hair_color) => onAppearance({ hair_color })}
      />
      <Swatches
        legend="Тон кожи"
        name="skin"
        options={SKINS}
        value={appearance.skin}
        onChoose={(skin) => onAppearance({ skin })}
      />
      {onShirt && (
        <Swatches
          legend="Цвет футболки"
          name="color"
          options={SHIRTS}
          value={look.color as Character["color"]}
          paint={lookColor}
          onChoose={onShirt}
        />
      )}
    </div>
  );
}
