import type { Clothing, Person } from "../api";

export type Look = Person["look"];

/** The same look with one thing changed. */
export const withItem = (
  look: Look,
  item: Pick<Clothing, "slot" | "key">,
): Look => ({ ...look, [item.slot]: item.key });
