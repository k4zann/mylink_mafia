import { expect, it } from "vitest";
import { nextChoice, subtitleAt } from "./subtitles";

const tracks = [
  {
    language: "ru" as const,
    lines: [
      { start: 0, end: 2, text: "Привет" },
      { start: 3, end: 5, text: "Пока" },
    ],
  },
  { language: "kk" as const, lines: [{ start: 0, end: 2, text: "Сәлем" }] },
];

it.each([
  ["ru", 0, "Привет"],
  ["ru", 2, ""],
  ["ru", 3.5, "Пока"],
  ["kk", 1, "Сәлем"],
  ["off", 1, ""],
] as const)("shows %s subtitles at %d s", (choice, seconds, text) => {
  expect(subtitleAt(tracks, choice, seconds)).toBe(text);
});

it("cycles through both languages and off", () => {
  expect(nextChoice("ru")).toBe("kk");
  expect(nextChoice("kk")).toBe("off");
  expect(nextChoice("off")).toBe("ru");
});
