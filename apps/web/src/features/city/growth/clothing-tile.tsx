import { CheckIcon, LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Clothing, Person } from "../api";
import { Avatar } from "../avatar";
import { withItem } from "./look";

/** One item, drawn as the user wearing it. */
export function ClothingTile({
  item,
  person,
  onWear,
}: {
  item: Clothing;
  person: Person;
  onWear: () => void;
}) {
  const worn = person.look[item.slot] === item.key;
  return (
    <button
      type="button"
      aria-pressed={worn}
      // A locked item stays reachable, so a screen reader can say what it is given for.
      aria-disabled={!item.owned || undefined}
      onClick={() => {
        if (item.owned && !worn) onWear();
      }}
      className={cn(
        "relative flex size-full flex-col items-center rounded-3xl border-2 border-transparent bg-muted px-2 pt-3.5 pb-2.5 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none",
        item.owned && !worn && "hover:bg-[#e0e8f2]",
        worn && "border-primary",
        !item.owned && "cursor-default border-dashed border-[#cdd8e6] bg-card",
      )}
    >
      <Avatar
        person={{ ...person, look: withItem(person.look, item) }}
        background={false}
        className={cn("size-24 rounded-2xl", !item.owned && "opacity-55")}
      />
      <span className="mt-2 text-sm font-medium wrap-anywhere">
        {item.name}
      </span>
      {item.award && (
        <span className="mt-0.5 text-xs text-balance text-muted-foreground">
          За награду «{item.award}»
        </span>
      )}
      {worn && (
        <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />
          <span className="sr-only">Надето</span>
        </span>
      )}
      {!item.owned && (
        <span className="absolute top-2 right-2 grid size-6 place-items-center text-muted-foreground">
          <LockIcon className="size-4" aria-hidden />
          <span className="sr-only">Пока закрыто</span>
        </span>
      )}
    </button>
  );
}
