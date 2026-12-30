"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/features/auth/logout-button";
import type { User } from "@/features/auth/session";
import { type City, type Me, useCity, useMe } from "../api";
import { Avatar } from "../avatar";
import { Invitation } from "../character/invitation";
import { useWide } from "../panels/use-wide";
import { AttendanceCard, WorkdayCard } from "./attendance-card";
import { CityPreview, Coin } from "./city-preview";
import { DemoDrawer } from "./demo-drawer";
import { NewsCard } from "./news-card";
import { CARD, CardSkeleton, LoadError } from "./parts";
import { CharacterBanner, ProfileCard } from "./profile-card";
import { ServicesGrid } from "./services-grid";
import { HomeShell, type HomeTab } from "./shell";
import { TasksCard } from "./tasks-card";
import { WaitingCard } from "./waiting-card";

export function HomePage({
  user,
  extra,
}: {
  user: User;
  /** A card of another part of the app, shown among the city's own. */
  extra?: React.ReactNode;
}) {
  const city = useCity();
  const me = useMe();
  const [tab, setTab] = useState<HomeTab>("home");
  const wide = useWide();
  const ready = me.data?.team_ready_links ?? 0;
  const failed = [city, me].filter((query) => query.isError);

  return (
    <HomeShell
      user={user}
      tab={tab}
      onTab={setTab}
      avatar={
        me.data ? (
          <Link
            href="/city/growth"
            aria-label="Мой персонаж"
            className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-brand"
          >
            <Avatar person={me.data.person} className="size-9 rounded-full" />
          </Link>
        ) : (
          <span className="size-9 rounded-full bg-[#dde6f2]" />
        )
      }
      cityBadge={
        ready > 0 && (
          <span className="ml-auto flex items-center gap-1 rounded-lg bg-[#ebf5ff] px-1.5 py-0.5 text-[12px] font-semibold text-[#0072cc]">
            <Coin className="size-[18px]" />
            {ready}
          </span>
        )
      }
    >
      <h1 className="sr-only">Главная</h1>
      {city.data && me.data !== undefined ? (
        <Content
          user={user}
          city={city.data}
          me={me.data ?? undefined}
          extra={extra}
          tab={wide ? null : tab}
        />
      ) : failed.length > 0 ? (
        <LoadError
          error={failed[0].error}
          retrying={failed.some((query) => query.isFetching)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      ) : (
        <HomeSkeleton />
      )}
      {me.data && <DemoDrawer attendance={me.data.attendance} />}
    </HomeShell>
  );
}

const COLUMN = "grid min-w-0 gap-3 lg:gap-4";

function Content({
  user,
  city,
  me,
  extra,
  tab,
}: {
  user: User;
  city: City;
  /** Missing for a user who does not live in the city: they can only look. */
  me?: Me;
  extra: React.ReactNode;
  /** Null on a wide screen, where everything is on one page. */
  tab: HomeTab | null;
}) {
  const team = city.teams.find((team) => team.id === me?.person.team_id);
  // Without a character there is nothing of their own to show; without a team, little.
  const visitor = me ? (
    !team && <WaitingCard className="rounded-2xl" />
  ) : (
    <Invitation className="rounded-2xl">
      Пока вы в гостях. С персонажем здесь появятся ваши задачи, график и
      коллеги.
    </Invitation>
  );
  const profile = (
    <ProfileCard
      name={me?.person.name ?? user.name}
      position={me?.person.position ?? user.position.name}
      team={team?.name}
      email={me?.email ?? user.email}
      person={me?.person}
    >
      <CharacterBanner created={Boolean(me)} />
    </ProfileCard>
  );
  const preview = <CityPreview city={city} me={me} team={team} />;
  const services = <ServicesGrid user={user} city={city} me={me} />;
  const attendance = me && (
    <AttendanceCard attendance={me.attendance} now={city.now} />
  );
  const tasks = me && <TasksCard tasks={me.tasks} />;

  if (tab === null)
    return (
      <main className="mx-auto grid max-w-[1560px] grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-start gap-4 pb-16 max-xl:grid-cols-1">
        <div className={COLUMN}>
          {profile}
          {preview}
          {services}
          {extra}
        </div>
        <div className={COLUMN}>
          {attendance}
          {visitor}
          <NewsCard />
          {tasks}
          <p className="px-1 text-[13px] text-[#757575]">
            Демо: люди, команды и цифры придуманы.
          </p>
        </div>
      </main>
    );

  return (
    <main className={`mx-auto max-w-[720px] ${COLUMN}`}>
      {tab === "home" && (
        <>
          {me && <WorkdayCard attendance={me.attendance} now={city.now} />}
          {preview}
          {visitor}
          <NewsCard />
          {tasks}
          {extra}
        </>
      )}
      {tab === "attendance" && (attendance || visitor)}
      {tab === "services" && services}
      {tab === "profile" && (
        <>
          {profile}
          <div className={`${CARD} flex items-center justify-between p-4`}>
            <p className="min-w-0 text-[#757575] wrap-anywhere">{user.name}</p>
            <LogoutButton />
          </div>
        </>
      )}
    </main>
  );
}

function HomeSkeleton() {
  return (
    <div
      role="status"
      className="mx-auto grid max-w-[1560px] items-start gap-3 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-4"
    >
      <span className="sr-only">Загрузка…</span>
      <div className={COLUMN}>
        <CardSkeleton className="h-28 rounded-2xl lg:h-47" />
        <CardSkeleton className="h-[290px] rounded-[28px]" />
      </div>
      <CardSkeleton className="h-96 rounded-2xl" />
    </div>
  );
}
