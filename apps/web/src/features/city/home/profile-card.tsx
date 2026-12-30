"use client";

import {
  BriefcaseBusinessIcon,
  Building2Icon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  type LucideIcon,
  MailIcon,
  PhoneIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Person } from "../api";
import { Avatar } from "../avatar";
import { CARD } from "./parts";

/** "Сериккызы А." from "Алия Сериккызы". */
export function shortName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length > 0 ? `${rest.join(" ")} ${first[0]}.` : first;
}

/** "al***@example.com" */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}***@${domain}`;
}

// The demo keeps no phone numbers.
const PHONE = "+7 (700) 000-00-72";
const PHONE_MASKED = "+7 (700) ***-**-72";

/** Users who do not live in the city have no character and no team. */
export function ProfileCard({
  name,
  position,
  team,
  email,
  person,
  children,
}: {
  name: string;
  position: string;
  team?: string;
  email: string;
  person?: Person;
  /** Shown under the facts, for example the way to the character. */
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const Eye = open ? EyeOffIcon : EyeIcon;
  return (
    <section aria-label="Профиль" className={cn(CARD, "p-4")}>
      <div className="relative flex gap-5 max-sm:gap-4">
        {person ? (
          <Avatar
            person={person}
            className="size-[150px] rounded-2xl max-sm:size-24"
          />
        ) : (
          <span className="grid size-[150px] shrink-0 place-items-center rounded-2xl bg-[#dde6f2] text-[#5b6f8f] max-sm:size-24">
            <UserRoundIcon className="size-14 max-sm:size-10" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl leading-7 font-semibold wrap-anywhere">
              {shortName(name)}
            </h1>
            <button
              type="button"
              aria-label={open ? "Скрыть контакты" : "Показать контакты"}
              aria-pressed={open}
              onClick={() => setOpen(!open)}
              className="grid size-7 place-items-center rounded-lg text-[#757575] outline-none hover:bg-[#f5f5f5] focus-visible:ring-3 focus-visible:ring-brand/40"
            >
              <Eye className="size-[18px]" aria-hidden />
            </button>
            <span className="ml-auto rounded-lg border border-[#bfe8cb] bg-[#effaf2] px-2 py-0.5 text-[13px] font-medium text-[#1c7a37]">
              Активный
            </span>
          </div>
          <ul className="mt-2 grid gap-2 text-[#757575]">
            <Fact
              icon={BriefcaseBusinessIcon}
              label="Должность"
              value={position}
            />
            <Fact
              icon={Building2Icon}
              label="Компания"
              value={
                team
                  ? `ТОО «My Startups», команда ${team}`
                  : "ТОО «My Startups»"
              }
            />
            <Fact
              icon={PhoneIcon}
              label="Телефон"
              value={open ? PHONE : PHONE_MASKED}
            />
            <Fact
              icon={MailIcon}
              label="Почта"
              value={open ? email : maskEmail(email)}
            />
          </ul>
        </div>
        {person && (
          <Link
            href="/city/growth"
            aria-label="Мой персонаж"
            className="absolute right-0 bottom-0 grid size-10 place-items-center rounded-xl bg-[#ddefff] text-brand outline-none hover:bg-[#cfe7ff] focus-visible:ring-3 focus-visible:ring-brand/40 max-lg:hidden"
          >
            <ChevronRightIcon className="size-5" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** The blue strip in the profile that leads to the character. */
export function CharacterBanner({ created }: { created: boolean }) {
  return (
    <div className="mt-4 flex items-center gap-4 rounded-[22px] bg-[#e8f3ff] p-4 max-sm:flex-col max-sm:items-stretch">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {created
            ? "Ваш персонаж живёт в MyCity"
            : "Создайте своего персонажа"}
        </p>
        <p className="text-[13px] text-[#0a4676]">
          Имя, должность и команда берутся из профиля, меняется только внешность
        </p>
      </div>
      <Link
        href="/city/character"
        className="grid h-9 place-items-center rounded-full bg-brand px-5 font-medium whitespace-nowrap text-white outline-none hover:bg-[#0680e0] focus-visible:ring-3 focus-visible:ring-brand/40"
      >
        {created ? "Изменить внешность" : "Создать"}
      </Link>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="sr-only">{label}: </span>
      <span className="min-w-0 wrap-anywhere">{value}</span>
    </li>
  );
}
