import type { components } from "@/lib/api/schema";

type Track = components["schemas"]["SubtitleTrackOut"];

export type SubtitleChoice = Track["language"] | "off";

const CHOICES: SubtitleChoice[] = ["ru", "kk", "off"];

export function nextChoice(choice: SubtitleChoice): SubtitleChoice {
  return CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length];
}

export function subtitleAt(
  tracks: Track[],
  choice: SubtitleChoice,
  seconds: number,
): string {
  const lines = tracks.find((track) => track.language === choice)?.lines ?? [];
  return (
    lines.find((line) => line.start <= seconds && seconds < line.end)?.text ??
    ""
  );
}
