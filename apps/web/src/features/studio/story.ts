import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type Story = Schemas["Story"];
export type Shot = Schemas["Shot"];
export type Figure = Schemas["Figure"];
export type Drawing = Schemas["Drawing"];

/** The API's limits. */
export const LIMITS = {
  title: 60,
  line: 90,
  headline: 24,
  description: 600,
  shots: 16,
  figures: 3,
};

const WORDS_PER_SECOND = 2.6;
const MIN_SHOT_SECONDS = 1.1;
const MAX_WORDS = 8;

export function changeShot(
  story: Story,
  index: number,
  change: Partial<Shot>,
): Story {
  return { ...story, shots: replace(story.shots, index, change) };
}

export function changeFigure(
  shot: Shot,
  index: number,
  change: Partial<Figure>,
): Figure[] {
  return replace(shot.figures, index, change);
}

function replace<T>(items: T[], index: number, change: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...change } : item));
}

export function moveShot(story: Story, from: number, to: number): Story {
  if (to < 0 || to >= story.shots.length) return story;
  const shots = [...story.shots];
  shots.splice(to, 0, ...shots.splice(from, 1));
  return { ...story, shots };
}

/** The new last shot looks like the one before it, so only the words are missing. */
export function addShot(story: Story): Story {
  const last = story.shots[story.shots.length - 1];
  return {
    ...story,
    shots: [...story.shots, { ...last, line: "", headline: "" }],
  };
}

export function deleteShot(story: Story, index: number): Story {
  return { ...story, shots: story.shots.filter((_, i) => i !== index) };
}

export function storyError(story: Story): string | undefined {
  if (!story.title.trim()) return "Напишите название.";
  const empty = story.shots.findIndex(({ line }) => !line.trim());
  if (empty >= 0) return `Кадр ${empty + 1}: напишите реплику.`;
}

/** Other lines, or the same lines in another order, need a new recording. */
export function linesChanged(before: Story, after: Story): boolean {
  const lines = ({ shots }: Story) =>
    JSON.stringify(shots.map(({ line }) => line.trim()));
  return lines(before) !== lines(after);
}

function wordCount(line: string): number {
  return line.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

export function isLongLine(line: string): boolean {
  return wordCount(line) > MAX_WORDS;
}

/** An estimate: the real length is known once the voice is recorded. */
export function storySeconds(story: Story): number {
  return story.shots.reduce(
    (sum, { line }) =>
      sum + Math.max(MIN_SHOT_SECONDS, wordCount(line) / WORDS_PER_SECOND),
    0,
  );
}

/** The poses that are redrawn together with this drawing. */
export function posesOf(story: Story, drawing: Drawing): Drawing[] {
  return story.drawings.filter(({ based_on }) => based_on === drawing.id);
}
