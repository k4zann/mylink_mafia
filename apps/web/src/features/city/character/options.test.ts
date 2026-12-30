import { describe, expect, it } from "vitest";
import {
  ACCESSORIES,
  FIRST_DRAFT,
  locksOf,
  OUTFITS,
  randomDraft,
  toDraft,
  toggleAccessory,
  toLook,
} from "./options";

describe("randomDraft", () => {
  const locks = locksOf(undefined, []);

  it.each([0, 0.5, 0.999])("is complete when random() is %d", (value) => {
    const draft = randomDraft(undefined, locks, () => value);
    expect(toDraft(toLook(draft))).toEqual(draft);
    expect(draft.accessories).toContain("badge");
  });

  it("always changes the hair style", () => {
    const first = randomDraft(undefined, locks, () => 0);
    expect(randomDraft(first, locks, () => 0).appearance.hair).not.toBe(
      first.appearance.hair,
    );
  });

  it("never picks clothes that wait for an award", () => {
    const all = Object.keys(OUTFITS).length;
    for (let index = 0; index < all; index++) {
      const draft = randomDraft(undefined, locks, () => index / all);
      expect(locks).not.toHaveProperty(draft.outfit);
    }
  });
});

describe("toggleAccessory", () => {
  it("replaces what cannot be worn together", () => {
    expect(toggleAccessory(["badge", "cap", "tie"], "headphones")).toEqual([
      "badge",
      "tie",
      "headphones",
    ]);
  });

  it("takes off what is on", () => {
    expect(toggleAccessory(["badge", "cap"], "badge")).toEqual(["cap"]);
  });
});

describe("locksOf", () => {
  it("keeps award clothes from a person without a character", () => {
    expect(Object.keys(locksOf(undefined, []))).toEqual([
      "hero",
      "jetpack",
      "gold_jacket",
      "medal",
    ]);
    expect(locksOf(undefined, ["team_spirit"])).not.toHaveProperty("jetpack");
  });

  it("opens what the API says the person owns", () => {
    const clothes = [...Object.keys(OUTFITS), ...Object.keys(ACCESSORIES)].map(
      (key) => ({ key, owned: key !== "medal" }),
    );
    expect(locksOf(clothes, [])).toEqual({ medal: "Награда «Год вместе»" });
  });
});

it("keeps known values and replaces unknown ones", () => {
  const { appearance, look } = toLook(FIRST_DRAFT);
  const draft = toDraft({
    appearance: { ...appearance, skin: "#000000" },
    look: { ...look, color: "blue", accessories: ["crown", "badge"] },
  });
  expect(draft).toEqual({
    ...FIRST_DRAFT,
    appearance: { ...appearance, skin: "#f3cdaa" },
  });
});
