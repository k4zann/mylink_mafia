import type { Person, Team } from "../api";

/**
 * The contract between the 3D city and the rest of the app. The scene gets plain
 * data and reports what was selected. It never calls the API and shows no panels.
 */

export type PlaceKey =
  "square" | "cafe" | "park" | "homes" | "lake" | "parking" | "new_district";

export type SceneFocus =
  | { kind: "team"; teamId: number }
  | { kind: "place"; place: PlaceKey }
  | { kind: "person"; personId: number };

/** The HTML label above a building. */
export type TeamLabel = {
  title: string;
  /** A second line, such as "2 опоздания" or "Забрать 110 линков". */
  note?: string;
  /** A small line above the title, such as "Ваша команда". */
  overline?: string;
  /** The dot's colour. Without it there is no dot. */
  color?: string;
  /** The viewer's own team: a blue label and outline. */
  own?: boolean;
};

/** A round button above a place, for a daily quest. */
export type SceneMarker = {
  key: string;
  icon: "coffee" | "question" | "role";
  /** "team" is the viewer's own building. */
  place: "cafe" | "square" | "team";
  label: string;
};

export type CitySceneProps = {
  teams: Team[];
  people: Person[];
  /** By team id. */
  labels: Record<number, TeamLabel>;
  markers?: SceneMarker[];
  /** Keys of collected company awards; each adds something to the city. */
  companyAwards: string[];
  /** The three best teams, for the board in the square. */
  leaders: { name: string; score: number }[];
  residents: number;
  residentsGoal: number;
  celebration: boolean;
  night: boolean;
  viewerId: number | null;
  viewerTeamId: number | null;
  /** Walks people somewhere other than their status says, such as the viewer to the café. */
  visits?: Record<number, "cafe" | "square" | "team">;
  /** What the camera looks at. Null shows the whole city. */
  focus: SceneFocus | null;
  /** Pixels covered by panels, so that the focus stays in the free part. */
  insets?: { top?: number; right?: number; bottom?: number; left?: number };
  /** False draws a still preview: no input, no labels. */
  interactive?: boolean;
  onSelectTeam?: (teamId: number) => void;
  onSelectPerson?: (personId: number) => void;
  onSelectPlace?: (place: PlaceKey) => void;
  onSelectMarker?: (key: string) => void;
  /** Given once the scene is ready, for the zoom buttons. */
  onReady?: (controls: SceneControls) => void;
  className?: string;
};

export type SceneControls = {
  zoomIn: () => void;
  zoomOut: () => void;
  showAll: () => void;
};

export type CharacterStageProps = {
  person: Pick<Person, "appearance" | "look">;
  className?: string;
};
