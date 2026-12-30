import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type Clothing, cityActions, type Me, useCityAction } from "../api";
import { ClothingTile } from "./clothing-tile";
import { PurchaseBar } from "./purchase-bar";

const SLOTS: { slot: Clothing["slot"]; label: string }[] = [
  { slot: "outfit", label: "Одежда" },
  { slot: "accessory", label: "Аксессуары" },
  { slot: "color", label: "Цвет" },
];

/** The first press on a priced item only tries it on; the bar below buys it. */
export function Wardrobe({
  me,
  trying,
  onTry,
}: {
  me: Me;
  trying: Clothing | null;
  onTry: (item: Clothing | null) => void;
}) {
  const wear = useCityAction(cityActions.wear, { quiet: true });
  const buy = useCityAction(cityActions.buyClothing);

  function select(item: Clothing) {
    onTry(item);
    if (item.owned) wear.mutate(item.key, { onSettled: () => onTry(null) });
  }

  return (
    <Tabs
      defaultValue="outfit"
      className="gap-4"
      onValueChange={() => onTry(null)}
    >
      <TabsList
        aria-label="Гардероб"
        className="w-full rounded-full p-1 group-data-horizontal/tabs:h-11"
      >
        {SLOTS.map(({ slot, label }) => (
          <TabsTrigger
            key={slot}
            value={slot}
            className="rounded-full data-active:bg-card"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {SLOTS.map(({ slot }) => (
        <TabsContent key={slot} value={slot}>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {me.clothes
              .filter((item) => item.slot === slot)
              .map((item) => (
                <li key={item.key}>
                  <ClothingTile
                    item={item}
                    person={me.person}
                    worn={me.person.look[slot] === item.key}
                    trying={trying?.key === item.key}
                    disabled={wear.isPending || buy.isPending}
                    onSelect={() => select(item)}
                  />
                </li>
              ))}
          </ul>
        </TabsContent>
      ))}
      {trying && !trying.owned && (
        <PurchaseBar
          item={trying}
          person={me.person}
          links={me.links}
          buying={buy.isPending}
          onBuy={() => buy.mutate(trying.key, { onSuccess: () => onTry(null) })}
          onCancel={() => onTry(null)}
        />
      )}
    </Tabs>
  );
}
