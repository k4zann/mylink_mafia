import {
  Building2Icon,
  EyeOffIcon,
  type LucideIcon,
  MailIcon,
  UserRoundIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Person } from "../api";
import { Avatar } from "../avatar";
import { WORK_STATUS } from "../statuses";
import { Panel } from "./parts";

/** Users who do not live in the city have no character, team or status. */
export function ProfileCard({
  name,
  position,
  team,
  email,
  person,
  sharesStatus = true,
  className,
}: {
  name: string;
  position: string;
  team?: string;
  email: string;
  person?: Person;
  sharesStatus?: boolean;
  className?: string;
}) {
  return (
    <Panel
      aria-label="Профиль"
      className={cn("flex items-center gap-4 sm:gap-5", className)}
    >
      {person ? (
        <Avatar person={person} className="size-24 self-start rounded-2xl" />
      ) : (
        <span className="grid size-24 shrink-0 place-items-center self-start rounded-2xl bg-brand/10 text-[#0072d1]">
          <UserRoundIcon className="size-10" aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <h2 className="text-lg leading-tight font-semibold tracking-tight wrap-anywhere sm:text-xl">
            {name}
          </h2>
          {person && (
            <StatusBadge status={person.status} sharesStatus={sharesStatus} />
          )}
        </div>
        <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
          <Fact icon={UserRoundIcon} label="Должность" value={position} />
          {team && (
            <Fact
              icon={Building2Icon}
              label="Команда"
              value={`My Startups, команда ${team}`}
            />
          )}
          <Fact icon={MailIcon} label="Почта" value={email} />
        </ul>
      </div>
    </Panel>
  );
}

function StatusBadge({
  status,
  sharesStatus,
}: {
  status: Person["status"];
  sharesStatus: boolean;
}) {
  if (!sharesStatus || !status)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
        <EyeOffIcon className="size-3.5" aria-hidden />
        Скрыт от коллег
      </span>
    );
  const { label, color } = WORK_STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
      <span
        className="size-2 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden
      />
      {label}
    </span>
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
