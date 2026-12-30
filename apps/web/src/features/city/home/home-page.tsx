"use client";

import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";
import { type City, type Me, useCity, useMe } from "../api";
import { AttendanceCard } from "./attendance-card";
import { CityPreview } from "./city-preview";
import { ColleaguesCard } from "./colleagues-card";
import { CardSkeleton, GreyPage, LoadError, Panel } from "./parts";
import { ProfileCard } from "./profile-card";
import { TasksCard } from "./tasks-card";

export function HomePage({
  user,
  extra,
}: {
  user: User;
  /** A card of another part of the app, shown under the city's own. */
  extra?: React.ReactNode;
}) {
  return (
    <GreyPage>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-300 px-3 pt-3 pb-8 md:px-4 md:pt-4">
        <h1 className="sr-only">Главная</h1>
        <Content user={user} extra={extra} />
      </main>
    </GreyPage>
  );
}

function Content({ user, extra }: { user: User; extra: React.ReactNode }) {
  const city = useCity();
  const me = useMe();

  if (city.data && me.data !== undefined)
    return me.data ? (
      <Resident city={city.data} me={me.data} extra={extra} />
    ) : (
      <Visitor user={user} city={city.data} extra={extra} />
    );
  const failed = [city, me].filter((query) => query.isError);
  if (failed.length > 0)
    return (
      <LoadError
        error={failed[0].error}
        retrying={failed.some((query) => query.isFetching)}
        onRetry={() => failed.forEach((query) => void query.refetch())}
      />
    );
  return <HomeSkeleton />;
}

const COLUMNS =
  "grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]";
const PAIR = "grid gap-3 sm:grid-cols-2 md:gap-4";

function Resident({
  city,
  me,
  extra,
}: {
  city: City;
  me: Me;
  extra: React.ReactNode;
}) {
  const team = city.teams.find((team) => team.id === me.person.team_id);
  return (
    <div className={COLUMNS}>
      <div className="grid min-w-0 gap-3 md:gap-4">
        <ProfileCard
          name={me.person.name}
          position={me.person.position}
          team={team?.name}
          email={me.email}
          person={me.person}
          sharesStatus={me.shares_status}
        />
        <CityPreview city={city} me={me} team={team} />
        <div className={PAIR}>
          <AttendanceCard attendance={me.attendance} now={city.now} />
          <ColleaguesCard city={city} me={me} />
        </div>
        {extra}
      </div>
      <TasksCard tasks={me.tasks} />
    </div>
  );
}

function Visitor({
  user,
  city,
  extra,
}: {
  user: User;
  city: City;
  extra: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-3xl gap-3 md:gap-4">
      <ProfileCard
        name={user.name}
        position={user.position.name}
        email={user.email}
      />
      <CityPreview city={city} />
      {extra}
      <Panel>
        <p className="text-sm text-pretty text-muted-foreground">
          Вы пока не живёте в городе, поэтому задач и отметок о приходе здесь
          нет. Город можно посмотреть.
        </p>
      </Panel>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" className={COLUMNS}>
      <span className="sr-only">Загрузка…</span>
      <div className="grid gap-3 md:gap-4">
        <CardSkeleton className="h-41 sm:h-47" />
        <CardSkeleton className="h-72" />
        <div className={PAIR}>
          <CardSkeleton className="h-49" />
          <CardSkeleton className="h-49" />
        </div>
      </div>
      <CardSkeleton className="h-150" />
    </div>
  );
}
