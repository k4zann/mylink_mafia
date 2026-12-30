import { ShieldAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type Job, type JobStatus, type Stage, stageOf } from "./jobs";

const STATUSES: Record<
  JobStatus,
  { label: string; variant: React.ComponentProps<typeof Badge>["variant"] }
> = {
  queued: { label: "В очереди", variant: "secondary" },
  producing: { label: "Создаётся", variant: "secondary" },
  draft: { label: "Ждёт вас", variant: "default" },
  review: { label: "Ждёт проверки", variant: "default" },
  published: { label: "Опубликовано", variant: "outline" },
  rejected: { label: "Отклонено", variant: "outline" },
  failed: { label: "Ошибка", variant: "destructive" },
};

const DRAFTS: Record<Stage, string> = {
  story: "Проверьте историю",
  pictures: "Проверьте картинки",
  animation: "Проверьте анимацию",
  video: "Ждёт вас",
};

function labelOf(job: Job): string {
  if (job.status === "draft") return DRAFTS[stageOf(job)];
  if (job.status === "review" && job.is_safety_lesson && !job.can_publish)
    return "Ждёт эксперта";
  return STATUSES[job.status].label;
}

export function JobBadges({ job }: { job: Job }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant={STATUSES[job.status].variant}>{labelOf(job)}</Badge>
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
