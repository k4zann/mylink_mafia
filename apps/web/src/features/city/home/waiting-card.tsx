import {
  ChevronRightIcon,
  CompassIcon,
  HeartHandshakeIcon,
  type LucideIcon,
  NewspaperIcon,
  TargetIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { GOAL_HREF, NEWS_HREF } from "../panels/address";
import { Panel, PanelTitle } from "./parts";

const NOW: { icon: LucideIcon; href: string; text: string }[] = [
  { icon: NewspaperIcon, href: NEWS_HREF, text: "Прочитать новости" },
  { icon: TargetIcon, href: GOAL_HREF, text: "Посмотреть цель компании" },
  { icon: CompassIcon, href: "/city", text: "Осмотреться в городе" },
  {
    icon: HeartHandshakeIcon,
    href: "/city",
    text: "Найти коллегу в городе и сказать спасибо",
  },
];

/** For a person who has a character and waits for an admin to choose a team. */
export function WaitingCard({ className }: { className?: string }) {
  return (
    <Panel aria-labelledby="waiting-title" className={className}>
      <PanelTitle id="waiting-title" icon={UsersRoundIcon}>
        Администратор скоро добавит вас в команду
      </PanelTitle>
      <p className="mt-3 text-sm text-muted-foreground">
        Мы пришлём уведомление. А пока можно:
      </p>
      <ul className="-mx-2 mt-1">
        {NOW.map(({ icon: Icon, href, text }) => (
          <li key={text}>
            <Link
              href={href}
              className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-[0.9375rem] outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Icon
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <span className="flex-1">{text}</span>
              <ChevronRightIcon
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
