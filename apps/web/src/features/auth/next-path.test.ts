import { expect, it } from "vitest";
import { safeNextPath, withNext } from "./next-path";

it("keeps a path inside the site", () => {
  expect(safeNextPath("/videos/12?a=1")).toBe("/videos/12?a=1");
});

it.each([
  undefined,
  ["/videos/1", "/videos/2"],
  "https://evil.example",
  "//evil.example",
  "/\\evil.example",
  "/\t/evil.example",
  "javascript:alert(1)",
])("replaces %j with the home page", (next) => {
  expect(safeNextPath(next)).toBe("/");
});

it("adds the parameter only when it is needed", () => {
  expect(withNext("/login", "/videos/12")).toBe("/login?next=%2Fvideos%2F12");
  expect(withNext("/login", "/")).toBe("/login");
});
