"use client";

import {
  Building2Icon,
  CalendarClockIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  ClipboardListIcon,
  Clock3Icon,
  FolderOpenIcon,
  GraduationCapIcon,
  type LucideIcon,
  PlayIcon,
  TrendingUpIcon,
  UserRoundSearchIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { canOpenStudio } from "@/features/auth/roles";
import type { User } from "@/features/auth/session";
import type { City, Me } from "../api";
import { Avatar } from "../avatar";
import { shiftHours } from "./attendance-card";
import { HEADING } from "./parts";
import { notInDemo } from "./shell";

const BIG = "text-[26px] leading-8 font-semibold tabular-nums";
const GREY = "text-[#757575]";

/** Small windows into the rest of MyLink. Most of the numbers are invented. */
export function ServicesGrid({
  user,
  city,
  me,
}: {
  user: User;
  city: City;
  me?: Me;
}) {
  const team = city.people.filter(
    (person) => person.team_id === me?.person.team_id,
  );
  const faces = (team.length > 0 ? team : city.people).slice(0, 5);
  const hours = me && shiftHours(me.attendance);
  const today = new Intl.DateTimeFormat("ru", {
    timeZone: "Asia/Almaty",
    dateStyle: "long",
  }).format(new Date(city.now));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:gap-4">
      <Widget icon={Clock3Icon} name="График работы">
        <p className={BIG}>{hours ?? "9:00–18:00"}</p>
        <p className={GREY}>Пять дней в неделю, обед с 13:00</p>
      </Widget>
      <Widget icon={UsersRoundIcon} name="Сотрудники" href="/city">
        <div className="flex -space-x-2">
          {faces.map((person) => (
            <Avatar
              key={person.id}
              person={person}
              className="size-11 rounded-full ring-2 ring-white"
            />
          ))}
          {city.people.length > faces.length && (
            <span className="grid size-11 place-items-center rounded-full bg-[#ededed] font-semibold text-[#757575] ring-2 ring-white">
              +{city.people.length - faces.length}
            </span>
          )}
        </div>
        <p className={`mt-auto pt-3 ${GREY}`}>Справочная информация</p>
      </Widget>
      <Widget icon={Building2Icon} name="My Startups" href="/city">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["Команды", city.teams.length],
            ["Сотрудники", city.people.length],
          ].map(([label, value]) => (
            <p key={label} className="rounded-xl bg-[#f5f5f5] px-3 py-2.5">
              <span className="block text-[13px] text-[#555]">{label}</span>
              <span className="text-[22px] leading-7 font-semibold tabular-nums">
                {value}
              </span>
            </p>
          ))}
        </div>
      </Widget>
      <Widget icon={ClipboardListIcon} name="Анкеты">
        <ul className="grid gap-2 text-[#555]">
          {[
            ["Приглашён, заполнение", 5],
            ["На согласовании", 20],
            ["Проверка HR", 13],
          ].map(([label, value]) => (
            <li key={label} className="flex justify-between">
              <span>{label}</span>
              <span className="tabular-nums">{value}</span>
            </li>
          ))}
        </ul>
      </Widget>
      <Widget icon={FolderOpenIcon} name="База кандидатов">
        <p className={BIG}>312</p>
        <p className={GREY}>Кандидатов в списке</p>
      </Widget>
      <Widget icon={UserRoundSearchIcon} name="Вакансии" badge="+2">
        <p className={BIG}>16</p>
        <p className={GREY}>Вакансий в работе</p>
      </Widget>
      <Widget icon={GraduationCapIcon} name="Обучение" href="/learning">
        <p className="text-[#555]">
          Проходите курсы и аттестацию в системе обучения
        </p>
      </Widget>
      <Widget icon={CalendarClockIcon} name="Отпускные дни">
        <p className={BIG}>
          12 <span className="text-lg">дней</span>
        </p>
        <p className={GREY}>на {today}</p>
      </Widget>
      <Widget icon={TrendingUpIcon} name="Рост" href="/growth">
        <p className="text-[#555]">Ваш грейд и задачи до следующего</p>
      </Widget>
      <Widget icon={PlayIcon} name="Видео" href="/">
        <p className="text-[#555]">Короткие видео от коллег и экспертов</p>
      </Widget>
      {canOpenStudio(user) && (
        <Widget icon={ClapperboardIcon} name="Студия" href="/studio">
          <p className="text-[#555]">Загрузка и создание видео</p>
        </Widget>
      )}
    </div>
  );
}

const HEADER =
  "mb-4 flex w-full items-center gap-3 text-left outline-none focus-visible:underline";

function Widget({
  icon: Icon,
  name,
  badge,
  href,
  children,
}: {
  icon: LucideIcon;
  name: string;
  badge?: string;
  /** Without it the widget only says that the demo has no such part. */
  href?: React.ComponentProps<typeof Link>["href"];
  children: React.ReactNode;
}) {
  const header = (
    <>
      <span className="relative grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#ebf5ff] text-brand">
        <Icon className="size-5" strokeWidth={2.1} aria-hidden />
        {badge && (
          <span className="absolute -top-2 -right-2 rounded-md bg-[#ee2b2b] px-1 text-[11px] leading-4 font-medium text-white">
            {badge}
          </span>
        )}
      </span>
      <h2 className={`min-w-0 flex-1 truncate ${HEADING}`}>{name}</h2>
      <ChevronRightIcon className="size-5 text-[#a3a3a3]" aria-hidden />
    </>
  );
  return (
    <section className="relative flex min-h-[168px] flex-col overflow-hidden rounded-2xl bg-white py-4 pr-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-brand">
      {href ? (
        <Link href={href} className={HEADER}>
          {header}
        </Link>
      ) : (
        <button
          type="button"
          className={HEADER}
          onClick={() => notInDemo(name)}
        >
          {header}
        </button>
      )}
      {children}
    </section>
  );
}
