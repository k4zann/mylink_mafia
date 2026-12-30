import type { Clothing, Person } from "../api";

type Look = Person["look"];

/** The same look with one thing changed. */
export const withItem = (
  look: Look,
  item: Pick<Clothing, "slot" | "key">,
): Look => ({ ...look, [item.slot]: item.key });

/** How many links are missing to buy the item. */
export const missingLinks = (item: Pick<Clothing, "price">, links: number) =>
  Math.max(0, item.price - links);
