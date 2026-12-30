"use client";

import type { City, Me } from "../api";
import type { CityPanel } from "./address";
import { GoalPanel } from "./goal-panel";
import { NewsPanel } from "./news-panel";
import { Panel } from "./panel";
import { PersonPanel } from "./person-panel";
import { PlacePanel } from "./place-panel";
import { TeamPanel } from "./team-panel";

/** Draws the panel named in the address. */
export function OpenPanel({
  panel,
  city,
  me,
  onShowPerson,
}: {
  panel: CityPanel;
  city: City;
  /** Undefined while loading, null for people without a team. */
  me: Me | null | undefined;
  onShowPerson: () => void;
}) {
  switch (panel.kind) {
    case "news":
      return <NewsPanel city={city} me={me} />;
    case "goal":
      return <GoalPanel city={city} me={me} />;
    case "place":
      return <PlacePanel key={panel.place} place={panel.place} city={city} />;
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
          me={me}
          onShow={onShowPerson}
        />
      ) : (
        <NotFound text="Такого человека в городе нет." />
      );
    }
  }
}

function NotFound({ text }: { text: string }) {
  return (
    <Panel key={text} title="Здесь пусто">
      <p className="text-[0.9375rem]">{text}</p>
    </Panel>
  );
}
