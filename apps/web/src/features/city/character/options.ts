import type { Character, Clothing, Person } from "../api";

/** Everything a character can look like. The keys are the API's own lists. */

type Appearance = Character["appearance"];
export type Outfit = Character["outfit"];
export type Accessory = Character["accessories"][number];

/** The steps of the creator and the tabs of the editor. */
export const STEPS = ["Лицо", "Волосы", "Одежда", "Детали"] as const;

/** The whole look, as the creator and the editor keep and send it. */
export type Draft = Character;

export const SKINS = {
  "#f3cdaa": "Светлый",
  "#eabb92": "Тёплый",
  "#dca57a": "Загорелый",
  "#f0c6a0": "Бежевый",
  "#c98d63": "Бронзовый",
  "#8d5a3c": "Тёмный",
} satisfies Record<Appearance["skin"], string>;

export const FACES = {
  smile: "Улыбка",
  laugh: "Смех",
  wink: "Подмигивание",
  calm: "Спокойствие",
} satisfies Record<Appearance["face"], string>;

export const HAIR = {
  long: "Длинные",
  bun: "Пучок",
  curly: "Кудри",
  side: "Чёлка",
  short: "Короткие",
  bald: "Без волос",
  scarf: "Платок",
} satisfies Record<Appearance["hair"], string>;

export const HAIR_COLORS = {
  "#2b211d": "Тёмный",
  "#3a2a22": "Тёмно-каштановый",
  "#5b3d2a": "Каштановый",
  "#1d1a1c": "Чёрный",
  "#8a5a35": "Русый",
  "#6e6a68": "Седой",
  "#d8b06a": "Светлый",
  "#b4513a": "Рыжий",
  "#5b6fd6": "Синий",
  "#d86fa3": "Розовый",
} satisfies Record<Appearance["hair_color"], string>;

export const SCARF_COLORS = {
  "#5fa8a0": "Бирюзовый",
  "#5b8fc7": "Голубой",
  "#cf6470": "Малиновый",
  "#d9b24c": "Горчичный",
  "#8c7ac4": "Сиреневый",
  "#f2f0ea": "Молочный",
} satisfies Record<Appearance["scarf_color"], string>;

export const OUTFITS = {
  tshirt: "Футболка",
  hoodie: "Худи",
  dress: "Платье",
  suit: "Костюм",
  vest: "Жилет",
  hero: "Супергерой",
  gold_jacket: "Золотой пиджак",
} satisfies Record<Outfit, string>;

export const TOPS = {
  "#5b8fc7": "Голубой",
  "#e58a5f": "Оранжевый",
  "#6fae7a": "Зелёный",
  "#d9b24c": "Горчичный",
  "#8c7ac4": "Сиреневый",
  "#cf6470": "Малиновый",
  "#f2f0ea": "Молочный",
  "#3b4654": "Графитовый",
} satisfies Record<Character["color"], string>;

export const PANTS = {
  "#3b4654": "Графитовые",
  "#5a6678": "Серые",
  "#2f3a45": "Тёмные",
  "#7a6a5a": "Коричневые",
  "#4a5c4f": "Хаки",
} satisfies Record<Character["pants"], string>;

export const ACCESSORIES = {
  glasses: "Очки",
  headphones: "Наушники",
  cap: "Кепка",
  graduation_cap: "Шапочка",
  scarf: "Шарф",
  tie: "Галстук",
  badge: "Бейдж",
  backpack: "Рюкзак",
  jetpack: "Ранец",
  medal: "Медаль",
} satisfies Record<Accessory, string>;

/** Only one accessory of a group fits on a character. The API checks the same. */
const GROUPS: Accessory[][] = [
  ["cap", "graduation_cap", "headphones"],
  ["backpack", "jetpack"],
  ["scarf", "tie", "medal"],
];

/** These outfits have their own colours. */
export const hasTopColor = (outfit: Outfit) =>
  !["suit", "hero", "vest", "gold_jacket"].includes(outfit);
export const hasPantsColor = (outfit: Outfit) =>
  !["suit", "hero", "dress", "gold_jacket"].includes(outfit);

/** The look everyone starts from. */
export const FIRST_DRAFT: Draft = {
  appearance: {
    hair: "long",
    hair_color: "#2b211d",
    skin: "#f0c6a0",
    face: "smile",
    scarf_color: "#5fa8a0",
  },
  outfit: "tshirt",
  color: "#5b8fc7",
  pants: "#3b4654",
  accessories: ["badge"],
};

/** The keys of a list, with their own type instead of `string`. */
export const keysOf = <Key extends string>(options: Record<Key, string>) =>
  Object.keys(options) as Key[];

/** Puts an accessory on or takes it off. It replaces what cannot be worn with it. */
export function toggleAccessory(worn: Accessory[], key: Accessory) {
  if (worn.includes(key)) return worn.filter((other) => other !== key);
  const group = GROUPS.find((keys) => keys.includes(key)) ?? [];
  return [...worn.filter((other) => !group.includes(other)), key];
}

/** Clothes that wait for an award, with the words under their picture. */
export type Locks = Partial<Record<Outfit | Accessory, string>>;

const AWARDS: Locks = {
  hero: "Награда команде «Лучшее сотрудничество»",
  jetpack: "Награда команде «Командный дух»",
  gold_jacket: "Награда «Сотрудник месяца»",
  medal: "Награда «Год вместе»",
};

/**
 * What the person cannot wear yet. `clothes` come with a character; before that
 * only the company's own award can have opened something.
 */
export function locksOf(
  clothes: Pick<Clothing, "key" | "owned">[] | undefined,
  companyAwards: string[],
): Locks {
  const open = clothes
    ? clothes.filter((item) => item.owned).map((item) => item.key)
    : companyAwards.includes("team_spirit")
      ? ["jetpack"]
      : [];
  return Object.fromEntries(
    Object.entries(AWARDS).filter(([key]) => !open.includes(key)),
  );
}

const RANDOM_EXTRAS = [
  "glasses",
  "headphones",
  "cap",
  "scarf",
  "backpack",
] as const;

/** A new look that is never in the same hair style as `previous`. */
export function randomDraft(
  previous: Draft | undefined,
  locks: Locks,
  random: () => number = Math.random,
): Draft {
  const pick = <Item>(items: readonly Item[]) =>
    items[Math.floor(random() * items.length)];
  return {
    appearance: {
      hair: pick(
        keysOf(HAIR).filter((hair) => hair !== previous?.appearance.hair),
      ),
      hair_color: pick(keysOf(HAIR_COLORS)),
      skin: pick(keysOf(SKINS)),
      face: pick(keysOf(FACES)),
      scarf_color: pick(keysOf(SCARF_COLORS)),
    },
    outfit: pick(keysOf(OUTFITS).filter((outfit) => !(outfit in locks))),
    color: pick(keysOf(TOPS)),
    pants: pick(keysOf(PANTS)),
    accessories: ["badge", ...(random() < 0.6 ? [pick(RANDOM_EXTRAS)] : [])],
  };
}

/** The API returns the look as plain text; an unknown value becomes the first of its list. */
export function toDraft({
  appearance,
  look,
}: Pick<Person, "appearance" | "look">): Draft {
  const known = <Key extends string>(
    options: Record<Key, string>,
    value: string,
  ) => keysOf(options).find((key) => key === value) ?? keysOf(options)[0];
  return {
    appearance: {
      hair: appearance.hair,
      hair_color: known(HAIR_COLORS, appearance.hair_color),
      skin: known(SKINS, appearance.skin),
      face: appearance.face,
      scarf_color: known(SCARF_COLORS, appearance.scarf_color),
    },
    outfit: known(OUTFITS, look.outfit),
    color: known(TOPS, look.color),
    pants: known(PANTS, look.pants),
    accessories: look.accessories.filter(
      (key): key is Accessory => key in ACCESSORIES,
    ),
  };
}

/** The draft as a person's look, for the pictures. */
export const toLook = ({ appearance, ...look }: Draft) => ({
  appearance,
  look,
});
