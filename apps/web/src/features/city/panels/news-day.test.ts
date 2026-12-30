import { afterEach, expect, it, vi } from "vitest";
import {
  cityDay,
  forgetNewsClosed,
  rememberNewsClosed,
  wasNewsClosed,
} from "./news-day";

const today = cityDay("2026-12-30T00:10:00+05:00");

function storage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
}

const blocked = {
  getItem: () => {
    throw new Error("blocked");
  },
};

afterEach(() => {
  forgetNewsClosed(21);
  vi.unstubAllGlobals();
});

it.each([
  ["with storage", storage()],
  ["without storage", blocked],
])("keeps the news closed for one viewer and one day, %s", (_, value) => {
  vi.stubGlobal("localStorage", value);
  expect(wasNewsClosed(21, today)).toBe(false);
  rememberNewsClosed(21, today);
  expect(wasNewsClosed(21, "2026-12-30")).toBe(true);
  expect(wasNewsClosed(21, "2026-12-31")).toBe(false);
  expect(wasNewsClosed(null, today)).toBe(false);
  forgetNewsClosed(21);
  expect(wasNewsClosed(21, today)).toBe(false);
});
