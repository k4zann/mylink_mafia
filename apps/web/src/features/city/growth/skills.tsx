import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { SparklesIcon, UsersRoundIcon } from "lucide-react";
import type { Skill } from "../api";
import { Bar } from "../panels/look";
import { StepRow } from "./step-row";

/** The user's skills. Choosing one shows its steps. */
export function Skills({
  skills,
  locked,
}: {
  skills: Skill[];
  /** People without a team see the steps but can't finish them. */
  locked: boolean;
}) {
  return (
    <TabsPrimitive.Root defaultValue={skills[0]?.key}>
      {locked && (
        <p className="mb-4 flex items-center gap-3 rounded-2xl bg-[#e6f3ff] px-4 py-3 text-sm font-medium text-pretty">
          <UsersRoundIcon
            className="size-5 shrink-0 text-[#0068c0]"
            aria-hidden
          />
          Шаги откроются, когда администратор добавит вас в команду
        </p>
      )}
      <TabsPrimitive.List
        aria-label="Навыки"
        className="grid grid-cols-2 gap-2 sm:gap-2.5"
      >
        {skills.map((skill) => (
          <TabsPrimitive.Tab
            key={skill.key}
            value={skill.key}
            className="group flex min-w-0 flex-col rounded-3xl bg-muted p-3.5 text-left outline-none not-data-active:hover:bg-[#e5ebf4] focus-visible:ring-3 focus-visible:ring-ring data-active:bg-primary data-active:text-primary-foreground sm:p-5"
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span className="min-w-0 text-sm/6 font-medium wrap-anywhere sm:text-base/6">
                {skill.name}
              </span>
              <span className="text-xl/6 font-medium tabular-nums sm:text-2xl/6">
                <span className="sr-only">Уровень </span>
                {skill.level}
              </span>
            </span>
            <span className="mt-0.5 mb-3 block text-xs text-muted-foreground group-data-active:text-primary-foreground/70 sm:text-sm">
              {skill.description}
            </span>
            <Bar
              value={skill.experience / 100}
              label={skill.name}
              className="mt-auto w-full bg-[#d3dceb] group-data-active:bg-primary-foreground/20"
            />
          </TabsPrimitive.Tab>
        ))}
      </TabsPrimitive.List>
      {skills.map((skill) => (
        <TabsPrimitive.Panel
          key={skill.key}
          value={skill.key}
          className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <SkillSteps skill={skill} locked={locked} />
        </TabsPrimitive.Panel>
      ))}
      <p className="mt-5 text-xs/relaxed text-pretty text-muted-foreground sm:text-sm/relaxed">
        Опыт дают только дела, купить его за линки нельзя. Подробности видите
        только вы, коллеги видят уровень.
      </p>
    </TabsPrimitive.Root>
  );
}

function SkillSteps({ skill, locked }: { skill: Skill; locked: boolean }) {
  return (
    <>
      <h3 className="mt-6 text-xl font-medium tracking-tight">
        Как вырасти до {skill.level + 1} уровня
      </h3>
      <p className="mt-1 mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        <SparklesIcon className="size-4 shrink-0 text-brand" aria-hidden />
        ИИ подобрал шаги под вашу роль
      </p>
      <ul>
        {skill.steps.map((step) => (
          <StepRow key={step.key} step={step} locked={locked} />
        ))}
      </ul>
    </>
  );
}
