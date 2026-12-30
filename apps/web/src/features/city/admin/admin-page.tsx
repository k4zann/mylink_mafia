"use client";

import { useQuery } from "@tanstack/react-query";
import { adminQuery, useCity } from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError } from "../home/parts";
import { CompanyGoal, goalNeedsAdmin } from "./company-goal";
import { CompanyNews } from "./company-news";
import { EmployeeOfMonth } from "./employee-of-month";
import { Teams } from "./teams";
import { Waiting } from "./waiting";

export function AdminPage() {
  return (
    <GreyPage>
      <CityHeader />
      <main className="mx-auto w-full max-w-300 px-3 pt-2 pb-12 sm:px-6 lg:pt-4">
        <h1 className="sr-only">Управление MyCity</h1>
        <Content />
      </main>
    </GreyPage>
  );
}

const COLUMNS = "grid gap-3 md:gap-4 lg:grid-cols-2";

function Content() {
  const city = useCity();
  const admin = useQuery(adminQuery);

  if (city.data && admin.data) {
    const waiting = city.data.people.filter(
      (person) => person.team_id === null,
    );
    const goalFirst = goalNeedsAdmin(city.data.goal);
    // Side by side, a long list would leave its short neighbour mostly blank.
    const wide = goalFirst || waiting.length > 2;
    // The keys keep what is typed in a section when the two change places.
    const urgent = [
      <Waiting
        key="waiting"
        people={waiting}
        teams={city.data.teams}
        wide={wide}
      />,
      <CompanyGoal
        key="goal"
        city={city.data}
        admin={admin.data}
        wide={wide}
      />,
    ];
    return (
      <div className={COLUMNS}>
        {goalFirst ? urgent.reverse() : urgent}
        <EmployeeOfMonth
          city={city.data}
          canName={admin.data.can_name_employee}
        />
        <CompanyNews />
        <Teams city={city.data} className="lg:col-span-2" />
      </div>
    );
  }
  // Each automatic retry clears `isError`; the count keeps the message on the screen.
  const failed = [city, admin].filter(
    (query) => query.data === undefined && query.errorUpdateCount > 0,
  );
  if (failed.length > 0)
    return (
      <LoadError
        error={failed[0].error}
        retrying={failed.some((query) => query.isFetching)}
        onRetry={() => failed.forEach((query) => void query.refetch())}
      />
    );
  return (
    <div role="status" className={COLUMNS}>
      <span className="sr-only">Загрузка…</span>
      <CardSkeleton className="h-32" />
      <CardSkeleton className="h-32" />
      <CardSkeleton className="h-96" />
      <CardSkeleton className="h-96" />
      <CardSkeleton className="h-96 lg:col-span-2" />
    </div>
  );
}
