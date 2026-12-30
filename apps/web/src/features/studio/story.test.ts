import { expect, it } from "vitest";
import {
  addShot,
  changeShot,
  deleteShot,
  isLongLine,
  linesChanged,
  moveShot,
  posesOf,
  type Story,
  storyError,
  storySeconds,
} from "./story";
import { STORY } from "./story.fixture";

const lines = (story: Story) => story.shots.map(({ line }) => line);
const [first, second, third] = lines(STORY);

it("moves, deletes and changes shots without touching the original", () => {
  expect(lines(moveShot(STORY, 0, 2))).toEqual([second, third, first]);
  expect(lines(moveShot(STORY, 2, 1))).toEqual([first, third, second]);
  expect(moveShot(STORY, 0, -1)).toBe(STORY);
  expect(lines(deleteShot(STORY, 1))).toEqual([first, third]);
  expect(changeShot(STORY, 1, { camera: "shake" }).shots[1]).toEqual({
    ...STORY.shots[1],
    camera: "shake",
  });
  expect(lines(STORY)).toEqual([first, second, third]);
});

it("adds a shot that looks like the last one and still needs its line", () => {
  const story = addShot(STORY);
  expect(story.shots[3]).toEqual({
    ...STORY.shots[2],
    line: "",
    headline: "",
  });
  expect(storyError(story)).toBe("Кадр 4: напишите реплику.");
  expect(storyError(STORY)).toBeUndefined();
  expect(storyError({ ...STORY, title: " " })).toBe("Напишите название.");
});

it("asks for a new recording only when the spoken words change", () => {
  const changed = (story: Story) => linesChanged(STORY, story);
  expect(
    changed(changeShot(STORY, 0, { headline: "Ой", effect: "steam" })),
  ).toBe(false);
  expect(changed(changeShot(STORY, 0, { line: `${first} ` }))).toBe(false);
  expect(changed(changeShot(STORY, 0, { line: "Вечер." }))).toBe(true);
  expect(changed(moveShot(STORY, 0, 1))).toBe(true);
});

it("estimates the length from the words, with a minimum for each shot", () => {
  const story = (...texts: string[]): Story => ({
    ...STORY,
    shots: texts.map((line) => ({ ...STORY.shots[0], line })),
  });
  expect(storySeconds(story("Опять?!"))).toBeCloseTo(1.1);
  // A dash is not a word.
  expect(
    storySeconds(story("Опять?!", "раз два три четыре — пять шесть")),
  ).toBeCloseTo(1.1 + 6 / 2.6);
  expect(isLongLine("раз два три четыре пять шесть семь — восемь")).toBe(false);
  expect(isLongLine("раз два три четыре пять шесть семь восемь девять")).toBe(
    true,
  );
});

it("finds the poses based on a figure", () => {
  const [office, hero] = STORY.drawings;
  expect(posesOf(STORY, hero).map(({ id }) => id)).toEqual(["hero-shocked"]);
  expect(posesOf(STORY, office)).toEqual([]);
});
