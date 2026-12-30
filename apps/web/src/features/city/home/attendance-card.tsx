import {
  BadgeCheckIcon,
  Clock3Icon,
  LogInIcon,
  LogOutIcon,
  type LucideIcon,
  ScanFaceIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Me } from "../api";
import { attendanceMonth, type DayKind } from "./calendar";
import { formatClock, formatDay } from "./dates";
import { CARD, HEADING } from "./parts";

type Attendance = Me["attendance"];

const GREEN = "bg-[#12a5431f] text-[#0b6b36]";
const AMBER = "bg-[#ffe9b8] text-[#7a4d00]";

/** "10:00–19:00": the shift lasts nine hours with lunch. */
export function shiftHours({ expected_at }: Attendance): string | null {
  if (!expected_at) return null;
  const end = new Date(new Date(expected_at).getTime() + 9 * 3_600_000);
  return `${formatClock(expected_at)}–${formatClock(end.toISOString())}`;
}

/** Today's date and whether the terminal has seen the person. For phones. */
export function WorkdayCard({
  attendance,
  now,
}: {
  attendance: Attendance;
  now: string;
}) {
  const hours = shiftHours(attendance);
  const { check_in, late } = attendance;
  return (
    <section aria-label="Рабочий день" className={cn(CARD, "p-4")}>
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-12 w-9 place-items-center rounded-lg bg-[#efe6fb]">
          <Clock3Icon className="size-[18px] text-[#7a2fd0]" aria-hidden />
        </span>
        <div>
          <h1 className={HEADING}>{formatDay(now)}</h1>
          <p className="text-[13px] text-[#757575]">
            {hours ? `График работы: ${hours}` : "Сегодня смены нет"}
          </p>
        </div>
      </div>
      {check_in ? (
        <p
          className={cn(
            "flex items-center gap-2 rounded-xl px-3 py-2.5",
            late ? AMBER : GREEN,
          )}
        >
          <BadgeCheckIcon className="size-[18px] shrink-0" aria-hidden />
          Face ID, приход в {formatClock(check_in)}
          {late && ", опоздание"}
        </p>
      ) : (
        <p className="flex items-center gap-2 rounded-xl bg-[#f5f5f5] px-3 py-2.5 text-[#555]">
          <ScanFaceIcon
            className="size-[18px] shrink-0 text-brand"
            aria-hidden
          />
          Приход отметит терминал Face ID
        </p>
      )}
    </section>
  );
}

const DAY: Record<DayKind, string> = {
  off: "text-[#b3b3b3]",
  next: "text-[#555]",
  today: "font-semibold text-[#0072cc] ring-2 ring-brand ring-inset",
  ok: "bg-[#dff5e6] font-medium text-[#0b6b36]",
  late: "bg-[#ffe9b8] font-medium text-[#7a4d00]",
  rest: "bg-[#e6e9f8] text-[#35438a]",
};

const LEGEND = [
  ["#7fd39c", "Вовремя"],
  ["#f3bd4a", "Опоздание"],
  ["#a9b3e6", "Отпуск"],
];

/** The month so far. Only the person sees it. */
export function AttendanceCard({
  attendance,
  now,
}: {
  attendance: Attendance;
  now: string;
}) {
  const { expected_at, check_in, check_out, late } = attendance;
  const month = attendanceMonth(
    now,
    check_in ? (late ? "late" : "on-time") : "none",
  );
  // Without today's arrival: where the person usually is nine minutes early.
  const usual = expected_at
    ? formatClock(
        new Date(new Date(expected_at).getTime() - 9 * 60_000).toISOString(),
      )
    : "—";
  const stats = [
    [`${Math.round((month.onTime / month.workDays) * 100)}%`, "вовремя"],
    check_in ? [formatClock(check_in), "сегодня"] : [usual, "обычно"],
    [`${month.restDays} дня`, "отпуск"],
  ];

  return (
    <section aria-label="Моя посещаемость" className={cn(CARD, "p-5")}>
      <div className="flex items-center justify-between">
        <h2 className={cn(HEADING, "text-lg")}>Моя посещаемость</h2>
        <span className="text-[#757575] capitalize">
          {new Intl.DateTimeFormat("ru", {
            timeZone: "Asia/Almaty",
            month: "long",
          }).format(new Date(now))}
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {stats.map(([value, label]) => (
          <div
            key={label}
            className="flex flex-col-reverse rounded-2xl bg-[#f5f7fb] px-3.5 py-3"
          >
            <dt className="text-[13px] leading-4 text-[#6b6b6b]">{label}</dt>
            <dd className="text-[22px] leading-7 font-semibold tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 mb-3 grid grid-cols-2 gap-2">
        <Moment icon={LogInIcon} label="Приход" moment={check_in} />
        <Moment icon={LogOutIcon} label="Уход" moment={check_out} />
      </div>
      {check_in ? (
        <p
          className={cn(
            "flex h-9 items-center justify-center gap-1.5 rounded-[10px] font-medium",
            late ? AMBER : GREEN,
          )}
        >
          <BadgeCheckIcon className="size-[18px]" aria-hidden />
          {late ? "Опоздание, Face ID" : "Вовремя, Face ID"}
        </p>
      ) : (
        <p className="flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-[#f5f7fb] text-[#555]">
          <ScanFaceIcon className="size-[18px] text-brand" aria-hidden />
          Приход отметит терминал Face ID
        </p>
      )}
      <div
        role="img"
        aria-label={`Вовремя ${month.onTime} из ${month.workDays} рабочих дней`}
        className="mt-5 grid grid-cols-7 gap-1.5 text-center text-[13px]"
      >
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((name) => (
          <span key={name} className="pb-1 text-[#8c8c8c]">
            {name}
          </span>
        ))}
        {month.offset > 0 && (
          <span style={{ gridColumn: `span ${month.offset}` }} />
        )}
        {month.days.map((kind, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: days never move
            key={index}
            className={cn(
              "grid h-10 place-items-center rounded-full tabular-nums",
              DAY[kind],
            )}
          >
            {index + 1}
          </span>
        ))}
      </div>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#6b6b6b]">
        {LEGEND.map(([color, label]) => (
          <span key={label} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ background: color }}
            />
            {label}
          </span>
        ))}
      </p>
    </section>
  );
}

function Moment({
  icon: Icon,
  label,
  moment,
}: {
  icon: LucideIcon;
  label: string;
  moment: string | null;
}) {
  return (
    <p
      className={cn(
        "flex h-11 items-center gap-2 rounded-xl border border-dashed px-3 tabular-nums",
        moment
          ? "border-[#9bdcb0] bg-[#effaf2] font-medium text-[#0b6b36]"
          : "border-[#e3e3e3] bg-[#fafafa] text-[#8c8c8c]",
      )}
    >
      <Icon className="size-[18px]" aria-hidden />
      <span className="sr-only">{label}: </span>
      {moment ? (
        formatClock(moment)
      ) : (
        <>
          <span aria-hidden>--:--</span>
          <span className="sr-only">нет отметки</span>
        </>
      )}
    </p>
  );
}
