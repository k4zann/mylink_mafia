import { expect, it } from "vitest";
import { missingLinks, withItem } from "./look";

it("changes only the item's own part of the look", () => {
  const look = { outfit: "tshirt", accessory: "medal", color: "blue" };
  expect(withItem(look, { slot: "outfit", key: "hoodie" })).toEqual({
    outfit: "hoodie",
    accessory: "medal",
    color: "blue",
  });
});

it("counts the links missing for a purchase", () => {
  expect(missingLinks({ price: 35 }, 25)).toBe(10);
  expect(missingLinks({ price: 20 }, 25)).toBe(0);
});
