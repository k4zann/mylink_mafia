"use client";

import { CompassIcon, ScanFaceIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cityActions, type Me, useCityAction } from "../api";

const BUTTON = "h-11 w-full rounded-full text-[0.9375rem]";

/**
 * Stands in for the Face ID terminal at the office door: the page itself has
 * no button to mark an arrival.
 */
export function DemoDrawer({ attendance }: { attendance: Me["attendance"] }) {
  const checkIn = useCityAction(cityActions.checkIn);
  const checkOut = useCityAction(cityActions.checkOut);
  const [open, setOpen] = useState(false);
  const close = { onSuccess: () => setOpen(false) };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="fixed bottom-[92px] left-3 z-30 flex size-12 items-center justify-center gap-2 rounded-full bg-[#0b1220] font-medium text-white outline-none focus-visible:ring-3 focus-visible:ring-brand lg:bottom-4 lg:left-4 lg:h-13 lg:w-auto lg:bg-[#e9eff8]/95 lg:pr-5 lg:pl-4 lg:text-[#0b1220] lg:backdrop-blur-xl">
        <CompassIcon className="size-5" aria-hidden />
        <span className="max-lg:sr-only">События и навигация</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={12}
        className="w-80 gap-3 rounded-3xl p-5 text-[#0b1220]"
      >
        <PopoverTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <ScanFaceIcon className="size-5 text-brand" aria-hidden />
          Терминал Face ID
        </PopoverTitle>
        <PopoverDescription>
          В офисе приход отмечает терминал у входа. Здесь его можно заменить
          кнопкой.
        </PopoverDescription>
        {attendance.check_out ? (
          <p className="text-muted-foreground">Рабочий день закончен.</p>
        ) : attendance.check_in ? (
          <Button
            variant="secondary"
            className={BUTTON}
            disabled={checkOut.isPending}
            onClick={() => checkOut.mutate(undefined, close)}
          >
            Отметить уход
          </Button>
        ) : (
          <Button
            variant="brand"
            className={`${BUTTON} font-bold text-white`}
            disabled={checkIn.isPending}
            onClick={() => checkIn.mutate(undefined, close)}
          >
            Отметить приход
          </Button>
        )}
        <Link
          href="/city"
          className="grid h-11 place-items-center rounded-full bg-[#edf2f8] text-[0.9375rem] font-medium outline-none hover:bg-[#e1e8f1] focus-visible:ring-3 focus-visible:ring-brand/40"
        >
          Открыть MyCity
        </Link>
      </PopoverContent>
    </Popover>
  );
}
