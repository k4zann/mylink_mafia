import { ArrowUpRightIcon, Building2Icon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { City, Me, Team } from "../api";
import { goalOf, missingText } from "../goal/progress";
import { Links } from "../links";
import { CityScene } from "../scene";
import { MAIN_BUTTON } from "./parts";

/** A still picture of the real city. It keeps its room while the 3D part loads. */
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
  const goal = me && goalOf(me);
  return (
    <section
      aria-label="MyCity"
      className={cn(
        "relative isolate grid min-h-72 overflow-hidden lg:flex-1 rounded-3xl bg-[#d5e1f7]",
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
            <a
              href="#goal"
              className="flex h-11 items-center gap-3 rounded-full bg-card px-4 shadow-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Links amount={me.links} className="font-semibold" />
              <span className="h-4 w-px bg-border" aria-hidden />
              {goal
                ? `${goal.name}: ${missingText(goal, me.links)?.toLowerCase() ?? "можно получить"}`
                : "Выбрать цель"}
            </a>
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
