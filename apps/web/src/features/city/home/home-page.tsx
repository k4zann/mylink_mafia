"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { type City, type Me, useCity, useMe } from "../api";
import { Invitation } from "../character/invitation";
import { AttendanceCard } from "./attendance-card";
import { CityPreview } from "./city-preview";
import { ColleaguesCard } from "./colleagues-card";
import { CardSkeleton, GreyPage, LoadError } from "./parts";
import { ProfileCard } from "./profile-card";
import { TasksCard } from "./tasks-card";
import { WaitingCard } from "./waiting-card";

export function HomePage({ user }: { user: User }) {
  return (
    <GreyPage>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-300 px-3 pt-3 pb-8 md:px-4 md:pt-4">
        <h1 className="sr-only">Главная</h1>
        <Content user={user} />
      </main>
    </GreyPage>
  );
}

function Content({ user }: { user: User }) {
  const city = useCity();
  const me = useMe();

  if (city.data && me.data !== undefined)
    return me.data ? (
      <Resident city={city.data} me={me.data} />
    ) : (
      <Visitor user={user} city={city.data} />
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
const COLUMN = "flex min-w-0 flex-col gap-3 md:gap-4";
const PAIR = "grid gap-3 sm:grid-cols-2 md:gap-4";

/** With fewer open tasks the right column would be mostly empty. */
const MANY_TASKS = 3;
const FILL = "lg:h-auto lg:min-h-72 lg:flex-1";

function Resident({ city, me }: { city: City; me: Me }) {
  const team = city.teams.find((team) => team.id === me.person.team_id);
  // Decided once: the cards should not jump when a task is closed.
  const [manyTasks] = useState(
    () => me.tasks.filter((task) => !task.completed).length >= MANY_TASKS,
  );
  const profile = (
    <ProfileCard
      name={me.person.name}
      position={me.person.position}
      team={team?.name}
      email={me.email}
      person={me.person}
      sharesStatus={me.shares_status}
    />
  );
  if (!team)
    return (
      <div className={cn(COLUMNS, "lg:items-stretch")}>
        <div className={COLUMN}>
          {profile}
          <WaitingCard />
        </div>
        <div className={COLUMN}>
          <CityPreview city={city} me={me} className={FILL} />
          {me.tasks.length > 0 && <TasksCard tasks={me.tasks} />}
        </div>
      </div>
    );
  const day = (
    <div className={PAIR}>
      <AttendanceCard attendance={me.attendance} now={city.now} />
      <ColleaguesCard city={city} me={me} />
    </div>
  );
  return (
    <div className={cn(COLUMNS, !manyTasks && "lg:items-stretch")}>
      <div className={COLUMN}>
        {profile}
        <CityPreview
          city={city}
          me={me}
          team={team}
          className={manyTasks ? undefined : FILL}
        />
        {manyTasks && day}
      </div>
      <div className={COLUMN}>
        <TasksCard tasks={me.tasks} />
        {!manyTasks && day}
      </div>
    </div>
  );
}

function Visitor({ user, city }: { user: User; city: City }) {
  return (
    <div className={cn(COLUMNS, "lg:items-stretch")}>
      <div className="grid min-w-0 content-start gap-3 md:gap-4">
        <ProfileCard
          name={user.name}
          position={user.position.name}
          email={user.email}
        />
        <CityPreview city={city} className="lg:h-96" />
      </div>
      <Invitation>
        Пока вы в гостях. С персонажем здесь появятся ваши задачи, график и
        коллеги.
      </Invitation>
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
