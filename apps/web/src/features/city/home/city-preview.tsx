import { ArrowUpRightIcon, Building2Icon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { City, CompanyGoal, Me, Team } from "../api";
import { goalProgress } from "../goal/goal-text";
import { GOAL_HREF } from "../panels/address";
import { CityScene } from "../scene";
import { MAIN_BUTTON } from "./parts";

/** A still picture of the real city. Its height is fixed because the 3D part loads late. */
export function CityPreview({
  city,
  me,
  team,
  className,
}: {
  city: City;
  me?: Me;
  team?: Team;
  className?: string;
}) {
  return (
    <section
      aria-label="MyCity"
      className={cn(
        "relative isolate grid h-72 overflow-hidden rounded-3xl bg-[#d5e1f7]",
        className,
      )}
    >
      <div className="absolute inset-0 -z-10" aria-hidden inert>
        <CityScene
          className="size-full"
          interactive={false}
          teams={city.teams}
          people={city.people}
          labels={{}}
          companyAwards={city.company_awards}
          residents={city.residents}
          residentsGoal={city.residents_goal}
          celebration={city.celebration}
          night={false}
          viewerId={city.viewer_id}
          focus={null}
        />
      </div>
      <div className="flex flex-col justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="flex h-11 items-center gap-2.5 rounded-full bg-card pr-4 pl-1.5 font-semibold tracking-tight shadow-sm">
            <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
              <Building2Icon className="size-4" aria-hidden />
            </span>
            MyCity
          </h2>
          <Link
            href="/city"
            className={cn(
              buttonVariants({ variant: "brand" }),
              MAIN_BUTTON,
              "h-11 px-4 shadow-sm hover:bg-[color-mix(in_oklch,var(--brand),white_12%)] sm:px-5",
            )}
          >
            Войти в город
            <ArrowUpRightIcon data-icon="inline-end" aria-hidden />
          </Link>
        </div>
        {me && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href={GOAL_HREF}
              className="flex h-11 items-center rounded-full bg-card px-4 font-medium shadow-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              {goalText(city.goal)}
            </Link>
            {me.team_ready_links > 0 && team && (
              <Link
                href={`/city?team=${team.key}`}
                className="flex h-11 items-center gap-2 rounded-full bg-primary px-4 font-medium text-primary-foreground shadow-sm outline-none animate-in fade-in-0 zoom-in-95 hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring motion-reduce:animate-none"
              >
                <span className="size-2 rounded-full bg-brand" aria-hidden />+
                {me.team_ready_links} линков команде
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function goalText(goal: CompanyGoal | null) {
  if (!goal) return "Компания выбирает новую цель";
  return goal.state === "active"
    ? `Цель компании: ${goalProgress(goal)}`
    : "Цель компании достигнута";
}
