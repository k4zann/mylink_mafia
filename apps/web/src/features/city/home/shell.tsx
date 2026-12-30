"use client";

import {
  BotIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  ChartColumnIcon,
  ChevronDownIcon,
  CircleUserRoundIcon,
  ClapperboardIcon,
  ClipboardListIcon,
  FileCheckIcon,
  FilePenLineIcon,
  FileTextIcon,
  GraduationCapIcon,
  HeadsetIcon,
  HouseIcon,
  LayersIcon,
  LayoutGridIcon,
  type LucideIcon,
  MapIcon,
  NetworkIcon,
  PlayIcon,
  ScrollTextIcon,
  TableIcon,
  TrendingUpIcon,
  UserRoundCheckIcon,
  UserRoundSearchIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { toast } from "sonner";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { LogoutButton } from "@/features/auth/logout-button";
import { canOpenStudio } from "@/features/auth/roles";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { TeamLogo } from "./logo";
import { SHELL } from "./parts";

export type HomeTab = "home" | "attendance" | "services" | "profile";

/** The prototype shows more of MyLink than this demo has. */
export const notInDemo = (name: string) =>
  toast(`«${name}» не входит в демо`, {
    description: "Здесь показаны главная страница и MyCity.",
  });

const NAV =
  "flex h-10 w-full items-center gap-3 rounded-xl border border-transparent px-3 text-left text-[#333] outline-none hover:bg-[#fafafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[current]:border-[#d6ebff] aria-[current]:bg-[#ebf5ff] aria-[current]:text-[#0072cc] [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-[#8c8c8c] aria-[current]:[&>svg]:text-brand";

const tag = (text: string, color: string) => (
  <span
    className="ml-auto rounded-lg px-2 py-0.5 text-[11px] leading-4 font-medium text-white"
    style={{ background: color }}
  >
    {text}
  </span>
);

const count = (value: number) => (
  <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full border border-[#dbe3f0] bg-[#f5f8fd] px-1 text-[12px] font-medium text-[#3d5a94]">
    {value}
  </span>
);

/** Parts of MyLink that the demo only names. */
const STUBS: [LucideIcon, string, React.ReactNode?][][] = [
  [
    [ChartColumnIcon, "Дашборд"],
    [UsersRoundIcon, "Сотрудники"],
    [GraduationCapIcon, "Обучение"],
  ],
  [
    [CalendarDaysIcon, "Мой график"],
    [UserRoundCheckIcon, "Посещаемость"],
    [LayersIcon, "Графики работ"],
    [TableIcon, "Табель", tag("Скоро", "#8c8c8c")],
  ],
  [
    [BriefcaseBusinessIcon, "Вакансии", count(39)],
    [ClipboardListIcon, "Заявки на подбор", count(9)],
    [FilePenLineIcon, "Анкеты"],
    [UserRoundSearchIcon, "База кандидатов"],
  ],
  [
    [FileTextIcon, "Заявки"],
    [FileCheckIcon, "ЭДО"],
    [ScrollTextIcon, "Реестр приказов"],
    [Building2Icon, "Компания"],
    [NetworkIcon, "Орг. структура"],
  ],
  [[BotIcon, "ИИ-ассистент", tag("Бета", "#7a2fd0")]],
];

const TABS: [HomeTab, string, LucideIcon][] = [
  ["home", "Главная", HouseIcon],
  ["attendance", "Приход", CalendarCheckIcon],
  ["services", "Сервисы", LayoutGridIcon],
  ["profile", "Профиль", CircleUserRoundIcon],
];

/**
 * The frame of the home page: a menu at the side and a bar on top on wide
 * screens, a header and tabs at the bottom on phones.
 */
export function HomeShell({
  user,
  avatar,
  cityBadge,
  tab,
  onTab,
  children,
}: {
  user: User;
  /** The round picture that opens the character. */
  avatar: React.ReactNode;
  /** Shown beside «MyCity» in the menu. */
  cityBadge?: React.ReactNode;
  tab: HomeTab;
  onTab: (tab: HomeTab) => void;
  children: React.ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className={cn(SHELL, "flex h-dvh")}>
      <aside className="flex w-[264px] shrink-0 flex-col border-r border-[#eceef2] bg-white max-lg:hidden">
        <div className="flex h-16 shrink-0 items-center px-5">
          <TeamLogo />
        </div>
        <nav
          aria-label="Меню MyLink"
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-20"
        >
          <Link href="/home" className={NAV} aria-current="page">
            <HouseIcon fill="currentColor" aria-hidden />
            Главная
          </Link>
          <div className="mt-1 grid gap-1">
            <Link href="/city" className={NAV}>
              <MapIcon aria-hidden />
              MyCity
              {cityBadge ?? tag("Новое", "#2f9e44")}
            </Link>
            <Link href="/growth" className={NAV}>
              <TrendingUpIcon strokeWidth={1.7} aria-hidden />
              Рост
            </Link>
            <Link href="/" className={NAV}>
              <PlayIcon strokeWidth={1.7} aria-hidden />
              Видео
            </Link>
            {canOpenStudio(user) && (
              <Link href="/studio" className={NAV}>
                <ClapperboardIcon strokeWidth={1.7} aria-hidden />
                Студия
              </Link>
            )}
          </div>
          {STUBS.map((group) => (
            <div
              key={group[0][1]}
              className="mt-3 grid gap-1 border-t border-[#eceef2] pt-3"
            >
              {group.map(([Icon, name, extra]) => (
                <button
                  key={name}
                  type="button"
                  className={NAV}
                  onClick={() => notInDemo(name)}
                >
                  <Icon strokeWidth={1.7} aria-hidden />
                  {name}
                  {extra}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-4 bg-white px-4 max-lg:rounded-b-2xl lg:justify-end lg:px-5">
          <span className="mr-auto lg:hidden">
            <TeamLogo width={108} />
          </span>
          <div className="flex rounded-xl bg-[#ededed] p-[3px] text-[13px] font-medium max-lg:hidden">
            <span className="rounded-[9px] bg-white px-3 py-1.5">РУС</span>
            <button
              type="button"
              className="px-3 py-1.5 text-[#6b6b6b]"
              onClick={() => notInDemo("Казахский язык")}
            >
              ҚАЗ
            </button>
          </div>
          <button
            type="button"
            aria-label="Поддержка"
            className="text-brand max-lg:hidden"
            onClick={() => notInDemo("Поддержка")}
          >
            <HeadsetIcon className="size-5" aria-hidden />
          </button>
          <Popover>
            <PopoverTrigger className="flex h-9 items-center gap-3 rounded-xl bg-[#ededed] px-3.5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-brand/40 max-lg:hidden">
              My Startups
              <ChevronDownIcon className="size-4" aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={12}>
              <PopoverHeader>
                <PopoverTitle className="wrap-anywhere">
                  {user.name}
                </PopoverTitle>
                <PopoverDescription>{user.position.name}</PopoverDescription>
              </PopoverHeader>
              <LogoutButton />
            </PopoverContent>
          </Popover>
          {avatar}
        </header>
        <div
          ref={scroller}
          className="min-h-0 flex-1 overflow-y-auto p-3 max-lg:pb-40 lg:p-4"
        >
          {children}
        </div>
      </div>

      <nav
        aria-label="Разделы MyLink"
        className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-20 mx-auto flex h-16 max-w-md rounded-full bg-[#e2eaf5]/90 p-1.5 backdrop-blur-xl lg:hidden"
      >
        {TABS.map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            aria-current={tab === key ? "page" : undefined}
            onClick={() => {
              onTab(key);
              scroller.current?.scrollTo({ top: 0 });
            }}
            className="flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-[#6b6b6b] outline-none focus-visible:ring-3 focus-visible:ring-brand aria-[current]:bg-[#0b1220] aria-[current]:text-white"
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
