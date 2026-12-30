import {
  ChevronRightIcon,
  CompassIcon,
  type LucideIcon,
  SproutIcon,
  TrophyIcon,
  ZapIcon,
} from "lucide-react";
import Link from "next/link";
import type { Me } from "../api";
import { Panel, PanelTitle } from "./parts";

/** Where to go when there are few tasks, as on somebody's first day. */
export function IdeasCard({ me }: { me: Me }) {
  const ready = me.awards.filter((award) => award.state === "ready");
  const award = ready.find((award) => award.level === "personal") ?? ready[0];
  const answered = me.quests.filter((quest) => quest.answer !== null).length;
  return (
    <Panel aria-labelledby="ideas">
      <PanelTitle id="ideas" icon={CompassIcon}>
        Чем заняться
      </PanelTitle>
      <ul className="-mx-2 mt-3 grid gap-1">
        {award && (
          <Idea
            icon={TrophyIcon}
            href="/city/achievements"
            title="Забрать награду"
            detail={`«${award.name}» ждёт вас`}
          />
        )}
        {answered < me.quests.length && (
          <Idea
            icon={ZapIcon}
            href="/city"
            title="Пройти задания дня"
            detail={`Выполнено ${answered} из ${me.quests.length}`}
          />
        )}
        <Idea
          icon={SproutIcon}
          href="/city/growth"
          title="Сделать шаг к новому уровню"
          detail={`Сейчас ${me.person.level} уровень, ${me.level_experience} из 100`}
        />
      </ul>
    </Panel>
  );
}

function Idea({
  icon: Icon,
  href,
  title,
  detail,
}: {
  icon: LucideIcon;
  href: string;
  title: string;
  detail: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3.5 rounded-2xl px-2 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{title}</span>
          <span className="block text-sm text-muted-foreground">{detail}</span>
        </span>
        <ChevronRightIcon
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden
        />
      </Link>
    </li>
  );
}
