import { ShieldAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Job, JobStatus } from "./jobs";

const STATUSES: Record<
  JobStatus,
  { label: string; variant: React.ComponentProps<typeof Badge>["variant"] }
> = {
  queued: { label: "В очереди", variant: "secondary" },
  producing: { label: "Создаётся", variant: "secondary" },
  review: { label: "Ждёт проверки", variant: "default" },
  published: { label: "Опубликовано", variant: "outline" },
  rejected: { label: "Отклонено", variant: "outline" },
  failed: { label: "Ошибка", variant: "destructive" },
};

export function JobBadges({ job }: { job: Job }) {
  const { label, variant } = STATUSES[job.status];
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant={variant}>{label}</Badge>
      {job.is_safety_lesson && (
        <Badge variant="outline">
          <ShieldAlertIcon data-icon="inline-start" aria-hidden />
          Техника безопасности
        </Badge>
      )}
    </div>
  );
}

/** Where the video will appear, such as "Обучение · Электрик". */
export function audience(job: Job): string {
  return job.section === "fun"
    ? "Веселье"
    : `Обучение · ${job.position?.name ?? "Для всех"}`;
}
