import type { Shot, Story } from "./story";

const shot = (line: string, change: Partial<Shot> = {}): Shot => ({
  line,
  headline: "",
  place: "office",
  figures: [
    {
      drawing: "hero",
      side: "left",
      size: "medium",
      entrance: "pop",
      action: "breathe",
    },
  ],
  camera: "push_in",
  effect: "none",
  ...change,
});

/** For tests. */
export const STORY: Story = {
  title: "Кофемашина",
  topic: "Кофе",
  visual_style: "flat cartoon",
  drawings: [
    { id: "office", kind: "place", name: "Офис", description: "an office" },
    { id: "hero", kind: "figure", name: "Ерлан", description: "a man" },
    {
      id: "hero-shocked",
      kind: "figure",
      name: "Ерлан удивлён",
      description: "now shocked",
      based_on: "hero",
    },
  ],
  shots: [
    shot("Утро. Кружка готова!", { headline: "Утро!" }),
    shot("А кофемашина спит."),
    shot("Опять?!", { effect: "exclamations" }),
  ],
};
