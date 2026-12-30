/** The city is pale clay; only teams, windows and a few toys have strong colours. */
export const CLAY = {
  white: "#f6f8ff",
  light: "#e9eefc",
  shade: "#d3dcf5",
  mid: "#b9c7ec",
  deep: "#94a5d6",
  slate: "#6f82b8",
  navy: "#2b3a63",
  ink: "#1f2a47",
} as const;

export const ROAD = "#a6c0f2";
export const ROAD_LINE = "#dfe8fd";
export const TERRAIN = "#dde4f8";
export const TERRAIN_STEP = "#d2dbf4";

export const GLASS = {
  blue: "#8ea9e0",
  dark: "#4461a6",
  warm: "#f4e7b6",
  pane: "#a9cdea",
} as const;

export const GLOW = {
  window: "#ffcf7d",
  dim: "#c98f4a",
  lamp: "#fff0c4",
} as const;

export const TOY = {
  blue: "#1f8fff",
  coral: "#f4664a",
  yellow: "#f7c948",
  green: "#46c37b",
  leaf: "#5fcf96",
  mint: "#8fdcc0",
  purple: "#8b6cf0",
  orange: "#f59a37",
  pink: "#f2a3b8",
  water: "#6fcbf0",
  gold: "#f2bc3e",
  wood: "#c99b6d",
} as const;

/** The outline of the viewer's own and of the open building. */
export const OWN = "#008eff";

export const STATUS_OUTLINE = {
  green: null,
  yellow: "#f7ae2b",
  red: "#ee4f35",
} as const;

const TEAM_ACCENT: Record<string, string> = {
  mydocs: "#2f8cf0",
  accounting: "#f2b62f",
  security: "#1fbccb",
  myteam: "#f4664a",
  hr: "#46c37b",
  leads: "#e84c5b",
  mytime: "#8b5cf0",
  myhunt: "#f59331",
};

export const teamAccent = (key: string) => TEAM_ACCENT[key] ?? TOY.blue;
