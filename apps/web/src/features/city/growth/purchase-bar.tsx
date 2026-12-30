import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Clothing, Person } from "../api";
import { Avatar } from "../avatar";
import { MAIN_BUTTON } from "../home/parts";
import { plural } from "../statuses";
import { missingLinks, withItem } from "./look";

export function PurchaseBar({
  item,
  person,
  links,
  buying,
  onBuy,
  onCancel,
}: {
  item: Clothing;
  person: Person;
  links: number;
  buying: boolean;
  onBuy: () => void;
  onCancel: () => void;
}) {
  const missing = missingLinks(item, links);
  return (
    <div
      role="status"
      className="sticky bottom-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-3xl bg-primary p-3 text-primary-foreground shadow-lg duration-200 animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Avatar
          person={{ ...person, look: withItem(person.look, item) }}
          className="size-12 rounded-2xl"
        />
        <p>
          <span className="block font-medium">{item.name}</span>
          <span className="block text-sm text-primary-foreground/75">
            {missing > 0
              ? `Не хватает ${plural(missing, "линка", "линков", "линков")}`
              : `После покупки останется ${plural(links - item.price, "линк", "линка", "линков")}`}
          </span>
        </p>
      </div>
      <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
        <Button
          variant="ghost"
          className="h-11 rounded-full px-4 hover:bg-primary-foreground/10 hover:text-primary-foreground"
          disabled={buying}
          onClick={onCancel}
        >
          Отмена
        </Button>
        <Button
          variant="brand"
          className={cn(MAIN_BUTTON, "h-11 px-5")}
          disabled={buying || missing > 0}
          onClick={onBuy}
        >
          Купить за {item.price}
        </Button>
      </div>
    </div>
  );
}
