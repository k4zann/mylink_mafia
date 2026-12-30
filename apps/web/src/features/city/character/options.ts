import type { Appearance, Character, Person } from "../api";

/** Everything a character can look like. The keys are the API's own lists. */

export const HAIR = {
  short: "Короткая",
  long: "Длинная",
  bun: "Пучок",
  curly: "Кудри",
  bald: "Бритая",
} satisfies Record<Appearance["hair"], string>;

export const HAIR_COLORS = {
  "#2b211d": "Чёрный",
  "#6b4226": "Каштановый",
  "#a8452c": "Рыжий",
  "#c98d4b": "Русый",
  "#e6c36a": "Светлый",
  "#9aa0a8": "Седой",
  "#4aa79b": "Бирюзовый",
} satisfies Record<Appearance["hair_color"], string>;

export const SKINS = {
  "#f3cfae": "Светлый",
  "#e8b98f": "Средне-светлый",
  "#cf9668": "Средний",
  "#a56f48": "Средне-тёмный",
  "#7a4c31": "Тёмный",
} satisfies Record<Appearance["skin"], string>;

export const SHIRTS = {
  blue: "Синий",
  green: "Зелёный",
  coral: "Коралловый",
  purple: "Фиолетовый",
  yellow: "Жёлтый",
} satisfies Record<Character["color"], string>;

/** What a person chooses before the team. */
export type Draft = Appearance & Pick<Character, "color">;

/** The keys of a list, with their own type instead of `string`. */
export const keysOf = <Key extends string>(options: Record<Key, string>) =>
  Object.keys(options) as Key[];

// Everyday looks. The rest is there for those who want it.
const RANDOM_HAIR = ["short", "long", "bun", "curly"] as const;
const RANDOM_HAIR_COLORS = [
  "#2b211d",
  "#6b4226",
  "#a8452c",
  "#c98d4b",
  "#e6c36a",
] as const;

/** A new look that is never the same as `previous`. */
export function randomDraft(
  previous?: Appearance,
  random: () => number = Math.random,
): Draft {
  const pick = <Item>(items: readonly Item[]) =>
    items[Math.floor(random() * items.length)];
  return {
    hair: pick(RANDOM_HAIR.filter((hair) => hair !== previous?.hair)),
    hair_color: pick(RANDOM_HAIR_COLORS),
    skin: pick(keysOf(SKINS)),
    color: pick(keysOf(SHIRTS)),
  };
}

/** The API returns colours as plain text; an unknown one becomes the first of the list. */
export function toAppearance(appearance: Person["appearance"]): Appearance {
  const known = <Key extends string>(
    options: Record<Key, string>,
    value: string,
  ) => keysOf(options).find((key) => key === value) ?? keysOf(options)[0];
  return {
    hair: appearance.hair,
    hair_color: known(HAIR_COLORS, appearance.hair_color),
    skin: known(SKINS, appearance.skin),
  };
}
