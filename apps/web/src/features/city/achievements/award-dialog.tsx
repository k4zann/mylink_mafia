import { GiftIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Award, Team } from "../api";
import { MAIN_BUTTON } from "../home/parts";
import { CITY_COLORS } from "../panels/look";
import { awardIcon } from "./award-icons";
import { Confetti } from "./confetti";
import { awardHref } from "./destinations";

/** Shown after an award is collected. */
export function AwardDialog({
  award,
  teams,
  teamName,
  open,
  onOpenChange,
}: {
  award: Award | null;
  teams: Team[];
  teamName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!award) return null;
  const Icon = awardIcon(award.key);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          CITY_COLORS,
          "justify-items-center gap-0 rounded-4xl p-6 pt-10 text-center sm:max-w-md sm:p-8 sm:pt-10",
        )}
      >
        <div className="relative">
          <Confetti />
          <span className="relative grid size-28 place-items-center rounded-full bg-primary text-primary-foreground duration-500 animate-in zoom-in-50 motion-reduce:animate-none">
            <Icon className="size-11" strokeWidth={1.5} aria-hidden />
          </span>
        </div>
        <p className="mt-6 text-muted-foreground">
          Награда получена{teamName && `, команда ${teamName}`}
        </p>
        <DialogTitle className="mt-1 text-2xl leading-tight font-semibold tracking-tight">
          {award.name}
        </DialogTitle>
        <DialogDescription className="mt-2 max-w-72 text-base text-balance">
          {award.reason}
        </DialogDescription>
        <p className="mt-5 flex items-center gap-2 text-base font-medium">
          <GiftIcon className="size-5 shrink-0" aria-hidden />
          {award.effect}
        </p>
        <Link
          href={awardHref(award, teams)}
          className={cn(
            buttonVariants({ variant: "brand" }),
            MAIN_BUTTON,
            "mt-6 h-12 w-full text-base",
          )}
        >
          {award.level === "personal"
            ? "Посмотреть на персонаже"
            : "Посмотреть в городе"}
        </Link>
      </DialogContent>
    </Dialog>
  );
}
