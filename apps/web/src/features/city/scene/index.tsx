"use client";

import dynamic from "next/dynamic";
import type { CharacterStageProps, CitySceneProps } from "./types";

/** three.js needs a browser and is large, so it loads separately and never on the server. */
export const CityScene = dynamic<CitySceneProps>(
  () => import("./city-scene").then((module) => module.CityScene),
  { ssr: false },
);

/** The viewer's character on a round stage. */
export const CharacterStage = dynamic<CharacterStageProps>(
  () => import("./character-stage").then((module) => module.CharacterStage),
  { ssr: false },
);

export type * from "./types";
