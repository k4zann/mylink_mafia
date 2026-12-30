"use client";

import { ShieldAlertIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormError } from "@/features/auth/form";
import type { Job } from "./jobs";
import { type JobAction, useJobAction } from "./queries";

type ActionButton = {
  action: JobAction;
  label: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
};

function availableActions(job: Job, isAdmin: boolean): ActionButton[] {
  const regenerate: ActionButton[] = isAdmin
    ? [{ action: "regenerate", label: "Сделать заново", variant: "outline" }]
    : [];
  switch (job.status) {
    case "review":
      return [
        ...(job.can_publish
          ? [{ action: "publish" as const, label: "Опубликовать" }]
          : []),
        { action: "reject", label: "Отклонить", variant: "destructive" },
        ...regenerate,
      ];
    case "failed":
      return isAdmin
        ? [{ action: "retry", label: "Повторить" }, ...regenerate]
        : [];
    case "rejected":
      return regenerate;
    default:
      return [];
  }
}

export function JobActions({ job, isAdmin }: { job: Job; isAdmin: boolean }) {
  const router = useRouter();
  const run = useJobAction(job.id);
  const actions = availableActions(job, isAdmin);
  // Stays busy while the page of the new job opens.
  const busy =
    run.isPending || (run.isSuccess && run.variables === "regenerate");

  function start(action: JobAction) {
    run.mutate(action, {
      onSuccess: (result) => {
        if (action === "regenerate") router.push(`/studio/${result.id}`);
      },
    });
  }

  return (
    <>
      {job.status === "review" && job.is_safety_lesson && !job.can_publish && (
        <Alert>
          <ShieldAlertIcon aria-hidden />
          <AlertTitle>Нужно одобрение эксперта</AlertTitle>
          <AlertDescription>
            Это урок по технике безопасности.{" "}
            {job.position
              ? `Опубликовать его может только эксперт в должности «${job.position.name}».`
              : "Опубликовать его может только эксперт."}
          </AlertDescription>
        </Alert>
      )}
      <FormError error={run.error} />
      {actions.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {actions.map(({ action, label, variant }) => (
            <Button
              key={action}
              variant={variant}
              className="h-11 sm:px-4"
              disabled={busy}
              onClick={() => start(action)}
            >
              {busy && run.variables === action && (
                <Spinner data-icon="inline-start" aria-hidden />
              )}
              {label}
            </Button>
          ))}
        </div>
      )}
      {job.status === "published" && job.video_id !== null && (
        <Link
          href={`/videos/${job.video_id}`}
          className={buttonVariants({
            className: "h-11 sm:self-start sm:px-4",
          })}
        >
          Открыть в ленте
        </Link>
      )}
    </>
  );
}
