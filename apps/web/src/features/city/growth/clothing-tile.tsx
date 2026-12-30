import { CheckIcon, LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Clothing, Person } from "../api";
import { Avatar } from "../avatar";
import { Links } from "../links";
import { withItem } from "./look";

/** One item, drawn as the user wearing it. */
export function ClothingTile({
  item,
  person,
  worn,
  trying,
  disabled,
  onSelect,
}: {
  item: Clothing;
  person: Person;
  worn: boolean;
  trying: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const locked = item.locked_by !== null;
  return (
    <button
      type="button"
      aria-pressed={worn}
      // A locked item stays reachable, so a screen reader can say how to open it.
      aria-disabled={locked || disabled || undefined}
      onClick={() => {
        if (!locked && !disabled && !worn) onSelect();
      }}
      className={cn(
        "relative flex h-full w-full flex-col items-center overflow-hidden rounded-3xl bg-muted px-2 pt-6 pb-3 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none",
        !locked && !worn && "hover:bg-[#e5ebf4]",
        locked && "cursor-default",
        trying && "inset-ring-2 inset-ring-brand",
        worn && "bg-primary text-primary-foreground",
      )}
    >
      <Avatar
        person={{ ...person, look: withItem(person.look, item) }}
        background={false}
        className={cn("size-24 rounded-2xl", locked && "opacity-45 grayscale")}
      />
      <span className="mt-2 text-sm font-medium wrap-anywhere">
        {item.name}
      </span>
      {locked && (
        <span className="mt-0.5 text-xs text-balance text-muted-foreground">
          {item.locked_by}
        </span>
      )}
      <Corner item={item} worn={worn} />
    </button>
  );
}

function Corner({ item, worn }: { item: Clothing; worn: boolean }) {
  const box =
    "absolute top-2 right-2 flex h-7 items-center rounded-full bg-card text-xs text-foreground";
  if (worn)
    return (
      <span className={cn(box, "w-7 justify-center")}>
        <CheckIcon className="size-4" aria-hidden />
        <span className="sr-only">Надето</span>
      </span>
    );
  if (item.locked_by)
    return (
      <span className={cn(box, "w-7 justify-center")}>
        <LockIcon className="size-3.5" aria-hidden />
        <span className="sr-only">Закрыто</span>
      </span>
    );
  if (!item.owned)
    return (
      <span className={cn(box, "px-2.5")}>
        <Links amount={item.price} />
      </span>
    );
  return null;
}
