"use client";

import type { ReactNode } from "react";
import type { City, Me } from "../api";
import type { CityPanel } from "./address";
import { MAIN_BUTTON } from "./look";
import { CityLink } from "./navigation";
import { Panel, PanelError } from "./panel";
import { PersonPanel } from "./person-panel";
import { PlacePanel } from "./place-panel";
import { QuestPanel } from "./quest-panel";
import { TeamPanel } from "./team-panel";

/** Draws the panel named in the address. */
export function OpenPanel({
  panel,
  city,
  me,
  onRetryMe,
  onShowPerson,
}: {
  panel: CityPanel;
  city: City;
  /** Undefined while loading, null for people without a team. */
  me: Me | null | undefined;
  /** Set when `me` could not be loaded. */
  onRetryMe?: () => void;
  onShowPerson: () => void;
}) {
  switch (panel.kind) {
    case "place":
      return (
        <PlacePanel key={panel.place} place={panel.place} city={city} me={me} />
      );
    case "team": {
      const team = city.teams.find((item) => item.key === panel.key);
      return team ? (
        <TeamPanel key={team.id} team={team} tab={panel.tab} city={city} />
      ) : (
        <NotFound text="Такой команды в городе нет." />
      );
    }
    case "person": {
      const person = city.people.find((item) => item.id === panel.id);
      return person ? (
        <PersonPanel
          key={person.id}
          person={person}
          city={city}
          onShow={onShowPerson}
        />
      ) : (
        <NotFound text="Такого человека в городе нет." />
      );
    }
    case "quest": {
      if (me === undefined)
        return onRetryMe ? (
          <Panel title="Задание дня">
            <PanelError onRetry={onRetryMe} />
          </Panel>
        ) : null;
      const quest = me?.quests.find((item) => item.key === panel.quest);
      return me && quest ? (
        <QuestPanel key={quest.key} quest={quest} me={me} city={city} />
      ) : (
        <NotFound text="Задания дня появятся, когда у вас будет персонаж.">
          <CityLink href="/city/character" className={MAIN_BUTTON}>
            Создать персонажа
          </CityLink>
        </NotFound>
      );
    }
  }
}

function NotFound({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <Panel key={text} title="Здесь пусто">
      <div className="space-y-4">
        <p className="text-[0.9375rem]">{text}</p>
        {children}
      </div>
    </Panel>
  );
}
