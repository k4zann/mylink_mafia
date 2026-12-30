"use client";

import { useState } from "react";
import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { type City, type Me, useCity, useMe } from "../api";
import { Invitation } from "../character/invitation";
import { GoalCard } from "../goal";
import { AttendanceCard } from "./attendance-card";
import { CityPreview } from "./city-preview";
import { ColleaguesCard } from "./colleagues-card";
import { CardSkeleton, GreyPage, LoadError } from "./parts";
import { ProfileCard } from "./profile-card";
import { TasksCard } from "./tasks-card";
import { ThanksCard } from "./thanks-card";
import { TodayCard } from "./today-card";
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

// On a phone both columns become one, in the order given to the cards.
// On a computer the city grows until both columns end together.
const COLUMNS =
  "grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]";
const COLUMN = "min-w-0 gap-3 max-lg:contents md:gap-4 lg:flex lg:flex-col";
// The names of colleagues need more room than the two times.
const PAIR = "grid gap-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-4";

/** With fewer tasks the right column is short, so the city goes there, and thanks to the left. */
const MANY_TASKS = 3;

function Resident({ city, me }: { city: City; me: Me }) {
  const team = city.teams.find((team) => team.id === me.person.team_id);
  // Decided once: the city should not jump when a task is closed.
  const [manyTasks] = useState(
    () => me.tasks.filter((task) => !task.completed).length >= MANY_TASKS,
  );
  const preview = (
    <CityPreview city={city} me={me} team={team} className="max-lg:order-6" />
  );
  const thanks = me.thanks.length > 0 && (
    <ThanksCard city={city} me={me} className="max-lg:order-4" />
  );
  return (
    <div className={COLUMNS}>
      <div className={COLUMN}>
        <TodayCard
          city={city}
          me={me}
          name={me.person.name}
          className="max-lg:order-1"
        />
        {(manyTasks || !team) && preview}
        {team && (
          <div className={cn(PAIR, "max-lg:order-3")}>
            <AttendanceCard attendance={me.attendance} now={city.now} />
            <ColleaguesCard city={city} me={me} />
          </div>
        )}
        {!manyTasks && team && thanks}
      </div>
      <div className={COLUMN}>
        <ProfileCard
          name={me.person.name}
          position={me.person.position}
          team={team?.name}
          email={me.email}
          person={me.person}
          sharesStatus={me.shares_status}
          className="max-lg:order-7"
        />
        {!team && <WaitingCard className="max-lg:order-2" />}
        <GoalCard me={me} className="max-lg:order-2" />
        {(manyTasks || !team) && thanks}
        {(team || me.tasks.length > 0) && (
          <TasksCard tasks={me.tasks} className="max-lg:order-5" />
        )}
        {!manyTasks && team && preview}
      </div>
    </div>
  );
}

function Visitor({ user, city }: { user: User; city: City }) {
  return (
    <div className={COLUMNS}>
      <div className={COLUMN}>
        <TodayCard
          city={city}
          me={null}
          name={user.name}
          className="max-lg:order-1"
        />
        <CityPreview city={city} className="max-lg:order-3" />
      </div>
      <div className={COLUMN}>
        <ProfileCard
          name={user.name}
          position={user.position.name}
          email={user.email}
          className="max-lg:order-4"
        />
        <Invitation className="max-lg:order-2 lg:flex-1">
          Пока вы в гостях. С персонажем здесь появятся ваша цель, задачи и
          коллеги.
        </Invitation>
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div role="status" className={COLUMNS}>
      <span className="sr-only">Загрузка…</span>
      <div className={COLUMN}>
        <CardSkeleton className="h-150" />
        <CardSkeleton className="h-72" />
      </div>
      <div className={COLUMN}>
        <CardSkeleton className="h-34" />
        <CardSkeleton className="h-64" />
        <CardSkeleton className="h-112" />
      </div>
    </div>
  );
}
