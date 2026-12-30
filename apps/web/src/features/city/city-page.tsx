"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { type City, type Me, useCity, useMe } from "./api";
import { CityHeader } from "./city-header";
import {
  personHref,
  placeHref,
  questHref,
  readPanel,
  teamHref,
} from "./panels/address";
import { CelebrationBanner } from "./panels/celebration-banner";
import { CityControls } from "./panels/city-controls";
import { panelFocus, questMarkers, teamLabels } from "./panels/city-view";
import { DemoControls } from "./panels/demo-controls";
import { CITY_COLORS, FLOATING } from "./panels/look";
import { CityLink, useGoTo } from "./panels/navigation";
import { useNight } from "./panels/night";
import { OpenPanel } from "./panels/open-panel";
import { Sheet } from "./panels/panel";
import { SceneBoundary } from "./panels/scene-boundary";
import { ToastPlace } from "./panels/toast-place";
import { GuestCard, TodayCard, TodayError } from "./panels/today-card";
import { useHeight } from "./panels/use-height";
import { usePanelKeys } from "./panels/use-panel-keys";
import { useWide } from "./panels/use-wide";
import { CityScene, type SceneControls, type SceneFocus } from "./scene";
import { canDraw3D } from "./scene/webgl";

export function CityPage() {
  const city = useCity();
  const me = useMe();
  const night = useNight();
  return (
    <div
      className={cn(
        CITY_COLORS,
        "relative h-dvh overflow-hidden",
        night ? "bg-[#16275c]" : "bg-[#dfe6fa]",
      )}
    >
      <CityHeader />
      {city.data ? (
        <CityScreen
          city={city.data}
          me={me.data}
          // Every retry starts as a new load, so the count is what remembers the failure.
          onRetryMe={
            me.data === undefined && me.errorUpdateCount > 0
              ? () => me.refetch()
              : undefined
          }
          night={night}
        />
      ) : (
        <main className="absolute inset-0 grid place-items-center p-6">
          {city.isError ? (
            <div
              className={cn(
                FLOATING,
                "max-w-sm space-y-4 rounded-3xl p-6 text-center",
              )}
            >
              <h1 className="text-xl font-semibold tracking-tight">
                Город не загрузился
              </h1>
              <p className="text-muted-foreground">
                Проверьте связь и попробуйте ещё раз.
              </p>
              <Button
                className="h-11 rounded-full px-6 text-base"
                onClick={() => city.refetch()}
              >
                Повторить
              </Button>
            </div>
          ) : (
            <Loading night={night} />
          )}
        </main>
      )}
    </div>
  );
}

function Loading({ night }: { night: boolean }) {
  return (
    <p
      role="status"
      className={cn(
        "flex items-center gap-3 font-medium",
        night && "text-white",
      )}
    >
      <Spinner aria-hidden />
      Загружаем город
    </p>
  );
}

function CityScreen({
  city,
  me,
  onRetryMe,
  night,
}: {
  city: City;
  me: Me | null | undefined;
  onRetryMe?: () => void;
  night: boolean;
}) {
  const goTo = useGoTo();
  const query = useSearchParams().toString();
  const panel = useMemo(() => readPanel(new URLSearchParams(query)), [query]);
  const wide = useWide();
  const [scene, setScene] = useState<SceneControls | null>(null);
  const { teams, people, celebration } = city;
  const ownTeam = teams.find((team) => team.id === city.viewer_team_id);
  usePanelKeys(panel !== null);

  const [seen, setSeen] = useState({ query, celebration });
  // When a celebration starts, the camera goes to the square once. The next panel takes it back.
  const [atParty, setAtParty] = useState(celebration && !panel);
  // On a phone every panel opens raised.
  const [lowered, setLowered] = useState(false);
  if (seen.query !== query || seen.celebration !== celebration) {
    setSeen({ query, celebration });
    setAtParty(celebration && !seen.celebration);
    if (seen.query !== query) setLowered(false);
  }
  const [sheetHeight, measure] = useHeight();
  const [footerHeight, footer] = useHeight();
  const sheet = useMemo(
    () => ({ lowered, setLowered, measure }),
    [lowered, measure],
  );

  // Clearing the focus for a moment turns the camera to the same person again.
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    if (!blinking) return;
    const frame = requestAnimationFrame(() => setBlinking(false));
    return () => cancelAnimationFrame(frame);
  }, [blinking]);

  const labels = useMemo(
    () => teamLabels(teams, city.viewer_team_id),
    [teams, city.viewer_team_id],
  );
  const markers = useMemo(() => questMarkers(me?.quests ?? []), [me?.quests]);
  const focus = useMemo<SceneFocus | null>(() => {
    if (blinking) return null;
    if (atParty) return { kind: "place", place: "square" };
    return panelFocus(panel, city, me);
  }, [blinking, atParty, panel, city, me]);
  const openQuest =
    panel?.kind === "quest"
      ? me?.quests.find((quest) => quest.key === panel.quest)
      : undefined;
  const visits = useMemo(
    () => (me && openQuest ? { [me.person.id]: openQuest.place } : undefined),
    [me, openQuest],
  );
  // The part of the picture that nothing covers.
  const insets = useMemo(() => {
    if (!wide)
      return {
        top: 128,
        right: 0,
        bottom: Math.max(sheetHeight, footerHeight + 24),
        left: 0,
      };
    return panel
      ? { top: 84, right: 408, bottom: 80, left: 16 }
      : { top: 84, right: 16, bottom: 80, left: 344 };
  }, [wide, panel, sheetHeight, footerHeight]);

  return (
    <main>
      <h1 className="sr-only">MyCity, город команд</h1>
      <SceneBoundary fallback={<TeamList city={city} insets={insets} />}>
        {/* Under the scene, so whatever it draws covers this. */}
        {!scene && canDraw3D() && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Loading night={night} />
          </div>
        )}
        <CityScene
          className="absolute inset-0"
          teams={teams}
          people={people}
          labels={labels}
          markers={markers}
          companyAwards={city.company_awards}
          residents={city.residents}
          residentsGoal={city.residents_goal}
          celebration={celebration}
          night={night}
          viewerId={city.viewer_id}
          viewerTeamId={city.viewer_team_id}
          visits={visits}
          focus={focus}
          insets={insets}
          onReady={setScene}
          onSelectTeam={(id) => {
            const team = teams.find((item) => item.id === id);
            if (team) goTo(teamHref(team.key));
          }}
          onSelectPerson={(id) => goTo(personHref(id))}
          onSelectPlace={(place) => goTo(placeHref(place))}
          onSelectMarker={(key) => {
            const quest = me?.quests.find((item) => item.key === key);
            if (quest) goTo(questHref(quest.key));
          }}
        />
      </SceneBoundary>
      <ToastPlace shift={(insets.left - insets.right) / 2} />
      <div
        ref={footer}
        className={cn(
          "pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2 *:pointer-events-auto lg:contents",
          panel && "max-lg:hidden",
        )}
      >
        {celebration && (
          // In the middle of the free part, or beside the buttons when it is narrow.
          <div
            className={cn(
              "pointer-events-none! flex justify-center *:pointer-events-auto lg:absolute lg:bottom-4 lg:z-10 lg:grid lg:*:col-start-2",
              panel
                ? "lg:right-[408px] lg:left-4 lg:grid-cols-[minmax(240px,1fr)_auto_1fr]"
                : "lg:right-4 lg:left-[344px] lg:grid-cols-[1fr_auto_minmax(240px,1fr)]",
            )}
          >
            <CelebrationBanner />
          </div>
        )}
        <div className="pointer-events-none! flex items-end justify-between *:pointer-events-auto lg:contents">
          {city.demo ? (
            <DemoControls
              city={city}
              className="lg:absolute lg:bottom-4 lg:left-4 lg:z-10"
            />
          ) : (
            <span />
          )}
          <CityControls
            scene={scene}
            hasTeam={ownTeam !== undefined}
            className="lg:absolute lg:right-4 lg:bottom-4 lg:z-10"
          />
        </div>
        {me && ownTeam && (
          <TodayCard
            team={ownTeam}
            me={me}
            className={cn(
              "lg:absolute lg:top-[84px] lg:left-4 lg:z-10 lg:w-[328px]",
              panel && "hidden",
            )}
          />
        )}
        {onRetryMe && (
          <TodayError
            onRetry={onRetryMe}
            className={cn(
              "lg:absolute lg:top-[84px] lg:left-4 lg:z-10 lg:w-[328px]",
              panel && "hidden",
            )}
          />
        )}
        {me === null && (
          <GuestCard
            className={cn(
              "lg:absolute lg:top-[84px] lg:left-4 lg:z-10 lg:w-[328px]",
              panel && "hidden",
            )}
          />
        )}
      </div>
      {panel && (
        <Sheet value={sheet}>
          <OpenPanel
            panel={panel}
            city={city}
            me={me}
            onRetryMe={onRetryMe}
            onShowPerson={() => {
              setAtParty(false);
              setBlinking(true);
            }}
          />
        </Sheet>
      )}
    </main>
  );
}

/** Instead of the 3D city, when the browser cannot draw it. */
function TeamList({
  city,
  insets: { top, right, bottom, left },
}: {
  city: City;
  insets: Record<"top" | "right" | "bottom" | "left", number>;
}) {
  return (
    <nav
      aria-label="Команды города"
      className="absolute grid place-items-center overflow-y-auto"
      style={{ top, right, bottom, left }}
    >
      <ul className={cn(FLOATING, "w-72 rounded-3xl p-3")}>
        {city.teams.map((team) => (
          <li key={team.id}>
            <CityLink
              href={teamHref(team.key)}
              className="flex h-11 items-center rounded-full px-4 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              {team.name}
            </CityLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
