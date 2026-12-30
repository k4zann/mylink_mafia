"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Insets } from "./camera";
import { TEAM_CELLS } from "./layout";
import { releaseCharacters } from "./model/character";
import { Building, hideHand } from "./parts/building";
import { CameraRig } from "./parts/camera-rig";
import { Confetti, Fireworks, Fountain } from "./parts/effects";
import { KeepPace } from "./parts/keep-pace";
import { LabelLayout } from "./parts/label-layout";
import { LabelList, Labels } from "./parts/labels";
import { Landmarks } from "./parts/landmarks";
import { Lighting } from "./parts/lighting";
import { People } from "./parts/people";
import { Traffic } from "./parts/traffic";
import { createRuntime } from "./runtime";
import type { CitySceneProps } from "./types";
import { useReducedMotion } from "./use-reduced-motion";
import { canDraw3D } from "./webgl";

/** The city. Everything it shows comes from its props; see `types.ts`. */
export function CityScene(props: CitySceneProps) {
  const [supported] = useState(canDraw3D);
  if (supported) return <Scene {...props} />;
  return props.interactive === false ? (
    <div className={cn("bg-[#dfe6fa]", props.className)} />
  ) : (
    <LabelList {...props} />
  );
}

function Scene({
  teams,
  people,
  companyAwards,
  celebration,
  night,
  viewerId,
  viewerTeamId,
  visits,
  focus,
  insets: { top = 0, right = 0, bottom = 0, left = 0 } = {},
  interactive = true,
  onSelectTeam,
  onSelectPerson,
  onSelectPlace,
  onReady,
  className,
  ...labels
}: CitySceneProps) {
  const reducedMotion = useReducedMotion();
  const still = reducedMotion || !interactive;
  const [runtime] = useState(createRuntime);
  // Fewer pixels help a slow computer most, and are seen least.
  const [sharpness, setSharpness] = useState(2);
  const surface = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const insets = useMemo<Insets>(
    () => ({ top, right, bottom, left }),
    [top, right, bottom, left],
  );

  // The city is loaded again every few seconds. Equal data must not look new.
  const teamList = teams.map(({ id, key }) => `${id}:${key}`).join();
  const teamKeys = useMemo(
    () =>
      new Map(
        teamList
          .split(",")
          .filter(Boolean)
          .map((team): [number, string] => {
            const [id, key] = team.split(":");
            return [Number(id), key];
          }),
      ),
    [teamList],
  );

  const focusedPerson =
    focus?.kind === "person"
      ? people.find(({ id }) => id === focus.personId)
      : undefined;
  // Someone at a desk can only be seen when the building is open.
  const isIndoors =
    focusedPerson !== undefined &&
    !celebration &&
    !visits?.[focusedPerson.id] &&
    (focusedPerson.status === "working" || focusedPerson.status === "meeting");
  const openTeamId =
    focus?.kind === "team"
      ? focus.teamId
      : isIndoors
        ? focusedPerson.team_id
        : null;

  useEffect(
    () => () => {
      hideHand();
      releaseCharacters();
    },
    [],
  );

  return (
    <div
      ref={surface}
      className={cn(
        "relative isolate select-none overflow-hidden",
        interactive
          ? "touch-none data-dragging:cursor-grabbing"
          : "pointer-events-none",
        className,
      )}
    >
      <Canvas
        className="absolute! inset-0"
        orthographic
        flat
        shadows="percentage"
        dpr={[1, interactive ? sharpness : 1.5]}
        frameloop={interactive ? "always" : "demand"}
        camera={{ near: 1, far: 420 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        aria-hidden="true"
      >
        <CameraRig
          runtime={runtime}
          focus={focus}
          teamKeys={teamKeys}
          insets={insets}
          still={still}
          interactive={interactive}
          surface={surface}
          onReady={onReady}
        />
        <Lighting night={night} still={still} />
        <Landmarks
          runtime={runtime}
          awards={companyAwards.join(" ")}
          still={still}
          onSelectPlace={interactive ? onSelectPlace : undefined}
        />
        {teams.map(
          (team) =>
            team.key in TEAM_CELLS && (
              <Building
                key={team.id}
                id={team.id}
                teamKey={team.key}
                level={Math.min(4, Math.max(1, team.level))}
                status={team.status}
                items={team.items.join(" ")}
                awards={team.awards.join(" ")}
                own={labels.labels[team.id]?.own ?? false}
                open={team.id === openTeamId}
                still={still}
                runtime={runtime}
                onSelect={interactive ? onSelectTeam : undefined}
              />
            ),
        )}
        <Traffic still={still} />
        <People
          runtime={runtime}
          people={people}
          teamKeys={teamKeys}
          visits={visits}
          celebration={celebration}
          viewerId={viewerId}
          still={still}
          onSelect={interactive ? onSelectPerson : undefined}
        />
        {!still && <Fountain runtime={runtime} />}
        {!still && celebration && <Confetti />}
        {!still && companyAwards.includes("record_year") && (
          <Fireworks runtime={runtime} />
        )}
        {interactive && sharpness > 1 && (
          <KeepPace onSlow={() => setSharpness((now) => now - 0.5)} />
        )}
        {interactive && (
          <LabelLayout runtime={runtime} layer={layer} insets={insets} />
        )}
      </Canvas>
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_62%,#dfe6fa_112%)] transition-opacity duration-1000",
          night && "opacity-0",
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,#0b1540_115%)] transition-opacity duration-1000",
          !night && "opacity-0",
        )}
      />
      {interactive && (
        <Labels
          {...labels}
          teams={teams}
          people={people}
          companyAwards={companyAwards}
          viewerId={viewerId}
          viewerTeamId={viewerTeamId}
          onSelectTeam={onSelectTeam}
          onSelectPerson={onSelectPerson}
          onSelectPlace={onSelectPlace}
          runtime={runtime}
          layer={layer}
          focusedTeamId={focus?.kind === "team" ? focus.teamId : null}
          focusedPersonId={focus?.kind === "person" ? focus.personId : null}
        />
      )}
    </div>
  );
}
