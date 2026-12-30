import { describe, expect, it } from "vitest";
import {
  HAIR_COLORS,
  keysOf,
  randomDraft,
  SHIRTS,
  SKINS,
  toAppearance,
} from "./options";

describe("randomDraft", () => {
  it.each([0, 0.5, 0.999])("is complete when random() is %d", (value) => {
    const draft = randomDraft(undefined, () => value);
    expect(draft.hair).not.toBe("bald");
    expect(keysOf(HAIR_COLORS)).toContain(draft.hair_color);
    expect(keysOf(SKINS)).toContain(draft.skin);
    expect(keysOf(SHIRTS)).toContain(draft.color);
  });

  it("always changes the hair style", () => {
    const first = randomDraft(undefined, () => 0);
    expect(randomDraft(first, () => 0).hair).not.toBe(first.hair);
  });
});

it("keeps known colours and replaces unknown ones", () => {
  expect(
    toAppearance({ hair: "bun", hair_color: "#a8452c", skin: "#000000" }),
  ).toEqual({ hair: "bun", hair_color: "#a8452c", skin: "#f3cfae" });
});
