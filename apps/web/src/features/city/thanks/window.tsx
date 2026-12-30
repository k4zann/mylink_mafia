import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HeartIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type { Person, Result } from "../api";
import { Avatar } from "../avatar";
import { CITY_COLORS, MainButton } from "../panels/look";

/** What the API accepts. */
const LONGEST = 140;
const CLOSES_AFTER = 2200;

/** A small window, or a sheet from the bottom on a phone. */
export function Window({ children }: { children: ReactNode }) {
  return (
    <DialogContent
      className={cn(
        CITY_COLORS,
        "block max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-3xl p-5 text-[0.9375rem] motion-reduce:animate-none sm:max-w-[26rem] sm:p-6",
        "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-none max-sm:translate-0 max-sm:rounded-b-none max-sm:data-open:slide-in-from-bottom-8",
        "[&>[data-slot=dialog-close]]:top-3 [&>[data-slot=dialog-close]]:right-3 [&>[data-slot=dialog-close]]:size-10 [&>[data-slot=dialog-close]]:rounded-full",
      )}
    >
      {children}
    </DialogContent>
  );
}

/** Like `useCityAction`, but the window shows the result and the error itself. */
export function useKindness<Input>(action: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["city"] }),
  });
}

export function Recipient({
  person,
  title,
}: {
  person: Person;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3 pr-10">
      <Avatar person={person} className="size-16 shrink-0 rounded-full" />
      <div className="min-w-0">
        <DialogTitle className="text-xl leading-6 font-semibold tracking-tight">
          {title}
        </DialogTitle>
        <DialogDescription className="mt-0.5 leading-5">
          {person.name}, {person.position.toLowerCase()}
        </DialogDescription>
      </div>
    </div>
  );
}

export function OwnWords({
  label,
  ...props
}: {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  autoFocus?: boolean;
}) {
  return (
    <div>
      <Textarea
        aria-label={label}
        placeholder={label}
        maxLength={LONGEST}
        className="min-h-20 resize-none rounded-2xl px-4 py-3 md:text-[0.9375rem]"
        {...props}
      />
      <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
        <span className="sr-only">Символов: </span>
        {props.value.length} из {LONGEST}
      </p>
    </div>
  );
}

export function Send({
  pending,
  disabled,
  error,
}: {
  pending: boolean;
  disabled?: boolean;
  error: Error | null;
}) {
  return (
    <div className="space-y-3">
      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-destructive"
        >
          {errorMessage(error)}
        </p>
      )}
      <MainButton type="submit" pending={pending} disabled={disabled}>
        Отправить
      </MainButton>
    </div>
  );
}

// Where the small hearts land around the big one, and when.
const HEARTS = [
  { at: "-top-2 -left-5 size-5 -rotate-12", delay: 150 },
  { at: "-top-5 left-1/2 size-4", delay: 300 },
  { at: "-top-1 -right-6 size-6 rotate-12", delay: 220 },
  { at: "-bottom-1 -left-7 size-4 rotate-6", delay: 380 },
  { at: "bottom-1 -right-8 size-4 -rotate-6", delay: 450 },
];

/** The warm moment after sending. It leaves on its own. */
export function Sent({
  person,
  title,
  onClose,
}: {
  person: Person;
  title: string;
  onClose: () => void;
}) {
  const message = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    // The button that had the focus is gone with the form.
    message.current?.focus();
    const timer = setTimeout(() => close.current(), CLOSES_AFTER);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      ref={message}
      tabIndex={-1}
      role="status"
      className="grid justify-items-center px-4 pt-10 pb-6 text-center outline-none"
    >
      <span className="relative text-[#f2557a]" aria-hidden>
        <HeartIcon className="size-20 fill-current motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500" />
        {HEARTS.map(({ at, delay }) => (
          <HeartIcon
            key={at}
            fill="currentColor"
            className={cn(
              "absolute opacity-70 fill-mode-backwards motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-6",
              at,
            )}
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      <DialogTitle className="mt-5 text-xl leading-6 font-semibold tracking-tight">
        {title}
      </DialogTitle>
      <DialogDescription className="mt-1 text-[0.9375rem]">
        {person.name.split(" ")[0]} получит уведомление
      </DialogDescription>
    </div>
  );
}
