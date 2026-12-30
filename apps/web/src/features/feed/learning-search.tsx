"use client";

import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { type LearningFilters, positionsQuery, topicsQuery } from "./queries";

const selectClass =
  "w-full [&>select]:h-11 [&>select]:text-base md:[&>select]:text-sm";

export function LearningSearch({
  filters,
  onChange,
}: {
  filters: LearningFilters;
  onChange: (filters: LearningFilters) => void;
}) {
  const [open, setOpen] = useState(false);
  const topics = useQuery({ ...topicsQuery, enabled: open });
  const positions = useQuery({ ...positionsQuery, enabled: open });
  const filtered = Object.keys(filters).length > 0;

  function apply(next: LearningFilters) {
    onChange(next);
    setOpen(false);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const q = String(form.get("q")).trim();
    const topic = String(form.get("topic"));
    const position = Number(form.get("position"));
    apply({
      ...(q && { q }),
      ...(topic && { topic }),
      ...(position && { position_id: position }),
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant={filtered ? "default" : "secondary"}
            size="icon"
            className="absolute top-20 right-3 z-10 size-11 md:top-3"
            aria-label={filtered ? "Изменить поиск" : "Поиск видео"}
          />
        }
      >
        <SearchIcon className="size-6" />
      </SheetTrigger>
      <SheetContent side="bottom" className="mx-auto max-w-lg rounded-t-xl">
        <SheetHeader>
          <SheetTitle>Поиск видео</SheetTitle>
          <SheetDescription>
            Можно смотреть видео любой должности.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="px-4 pb-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="q">Слова</FieldLabel>
              <Input
                id="q"
                name="q"
                type="search"
                className="h-11"
                maxLength={100}
                defaultValue={filters.q}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="topic">Тема</FieldLabel>
              <NativeSelect
                // Remounts when the options arrive, so the chosen one is selected.
                key={topics.dataUpdatedAt}
                id="topic"
                name="topic"
                className={selectClass}
                defaultValue={filters.topic ?? ""}
              >
                <NativeSelectOption value="">Любая</NativeSelectOption>
                {topics.data?.map((topic) => (
                  <NativeSelectOption key={topic} value={topic}>
                    {topic}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="position">Должность</FieldLabel>
              <NativeSelect
                key={positions.dataUpdatedAt}
                id="position"
                name="position"
                className={selectClass}
                defaultValue={filters.position_id ?? ""}
              >
                <NativeSelectOption value="">Любая</NativeSelectOption>
                {positions.data?.map((position) => (
                  <NativeSelectOption key={position.id} value={position.id}>
                    {position.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex gap-3">
              <Button type="submit" className="h-11 flex-1">
                Показать
              </Button>
              {filtered && (
                <Button
                  variant="outline"
                  className="h-11 flex-1"
                  onClick={() => apply({})}
                >
                  Моя лента
                </Button>
              )}
            </div>
          </FieldGroup>
        </form>
      </SheetContent>
    </Sheet>
  );
}
