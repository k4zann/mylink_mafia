import { expect, it } from "vitest";
import { readingTime } from "./reading-time";

it("tells the reading time", () => {
  expect(readingTime(40)).toBe("40 секунд");
  expect(readingTime(60)).toBe("1 минуту");
});
