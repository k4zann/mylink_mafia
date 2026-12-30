import { expect, it } from "vitest";
import { missingText, requestsOf } from "./progress";

it.each([
  [92, "Ещё 8 линков"],
  [99, "Ещё 1 линк"],
  [100, null],
  [130, null],
])("with %i of 100 links", (links, text) => {
  expect(missingText({ price: 100 }, links)).toBe(text);
});

it("finds the waiting request and the latest given one", () => {
  const request = (id: number, given_at: string | null) => ({
    id,
    reward: "coffee",
    name: "Кофе",
    price: 100,
    requested_at: "2026-12-01T00:00:00Z",
    given_at,
  });
  const { waiting, given } = requestsOf([
    request(1, "2026-12-02T00:00:00Z"),
    request(2, "2026-12-20T00:00:00Z"),
    request(3, null),
  ]);
  expect(waiting?.id).toBe(3);
  expect(given?.id).toBe(2);
  expect(requestsOf([])).toEqual({ waiting: undefined, given: undefined });
});
