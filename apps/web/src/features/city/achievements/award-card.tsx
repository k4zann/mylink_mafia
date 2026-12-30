import { MapPinIcon, ShirtIcon } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Award, Team } from "../api";
import { MAIN_BUTTON, Panel } from "../home/parts";
import { Bar } from "../panels/look";
import { awardIcon } from "./award-icons";
import { awardHref } from "./destinations";

/** Awards that come by themselves: there is no progress to show. */
const COMES_BY_ITSELF: Record<string, string> = {
  year_together: "Придёт сама, когда вы проработаете год",
  employee_of_month: "Компания раз в месяц называет одного человека",
};

export function AwardCard({
  award,
  teams,
  teamName,
  collecting,
  onCollect,
}: {
  award: Award;
  teams: Team[];
  teamName?: string;
  collecting: boolean;
  onCollect: () => void;
}) {
  const Icon = awardIcon(award.key);
  const comesByItself = COMES_BY_ITSELF[award.key];
  return (
    <Panel className="flex h-full min-h-22 items-center gap-3.5 sm:gap-4">
      <span
        className={cn(
          "grid size-13 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground",
          award.state === "in_progress" && "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-6" strokeWidth={1.6} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="leading-snug font-medium wrap-anywhere">{award.name}</h3>
        <p className="text-sm text-muted-foreground">
          {teamName && (
            <>
              <span className="text-foreground">{teamName}</span>
              <span aria-hidden> · </span>
            </>
          )}
          {award.effect}
        </p>
        {award.state === "in_progress" && comesByItself && (
          <p className="mt-1 text-sm text-pretty">{comesByItself}</p>
        )}
        {award.state === "in_progress" && !comesByItself && (
          <div className="mt-2 flex items-center gap-3">
            <Bar
              value={award.progress / award.goal}
              label={award.name}
              className="flex-1"
            />
            <span
              className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"
              aria-hidden
            >
              {award.progress} из {award.goal}
            </span>
          </div>
        )}
      </div>
      {award.state === "ready" && (
        <Button
          variant="brand"
          className={cn(MAIN_BUTTON, "h-11 px-5")}
          aria-label={`Забрать: ${award.name}`}
          disabled={collecting}
          onClick={onCollect}
        >
          Забрать
        </Button>
      )}
      {award.state === "received" && (
        <ShowButton
          href={awardHref(award, teams)}
          personal={award.level === "personal"}
          name={award.name}
        />
      )}
    </Panel>
  );
}

function ShowButton({
  href,
  personal,
  name,
}: {
  href: string;
  personal: boolean;
  name: string;
}) {
  const Icon = personal ? ShirtIcon : MapPinIcon;
  const label = personal ? "Показать на персонаже" : "Показать в городе";
  return (
    <Link
      href={href}
      title={label}
      aria-label={`${label}: ${name}`}
      className={cn(
        buttonVariants({ variant: "secondary" }),
        "size-11 rounded-full p-0",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </Link>
  );
}
