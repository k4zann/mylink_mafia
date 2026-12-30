import { expect, it } from "vitest";
import { withItem } from "./look";

it("changes only the item's own part of the look", () => {
  const look = { outfit: "tshirt", accessory: "medal", color: "blue" };
  expect(withItem(look, { slot: "outfit", key: "hoodie" })).toEqual({
    outfit: "hoodie",
    accessory: "medal",
    color: "blue",
  });
});
