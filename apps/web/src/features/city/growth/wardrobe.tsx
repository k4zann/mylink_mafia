import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Character, Clothing, Person } from "../api";
import { lookColor } from "../avatar-colors";
import { Swatches } from "../character/choice";
import { SHIRTS } from "../character/options";
import { CharacterStage } from "../scene";
import { ClothingTile } from "./clothing-tile";

const KINDS: { slot: Clothing["slot"]; label: string }[] = [
  { slot: "outfit", label: "Одежда" },
  { slot: "accessory", label: "Аксессуары" },
];

type Wear = (item: Pick<Clothing, "slot" | "key">) => void;

/** Basic things are free for everyone, special ones come with an award. One press puts a thing on. */
export function Wardrobe({
  person,
  clothes,
  onWear,
}: {
  person: Person;
  clothes: Clothing[];
  onWear: Wear;
}) {
  return (
    <Tabs defaultValue="outfit" className="gap-4">
      <TabsList
        aria-label="Гардероб"
        className="relative z-20 w-full rounded-full p-1 group-data-horizontal/tabs:h-11"
      >
        {KINDS.map(({ slot, label }) => (
          <TabsTrigger
            key={slot}
            value={slot}
            className="rounded-full data-active:bg-card"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* On a phone the character's card is far above, so it stands here too. The strip hides the clothes that scroll under the header. */}
      <div className="z-10 -mx-4 border-b bg-card pb-2 sm:-mx-7 lg:hidden [@media(min-height:44rem)]:sticky [@media(min-height:44rem)]:top-31 before:absolute before:inset-x-0 before:bottom-full before:h-32 before:bg-card [@media(max-height:44rem)]:before:hidden">
        <CharacterStage person={person} className="h-40 sm:h-52" />
      </div>
      {KINDS.map(({ slot }) => {
        const items = clothes.filter((item) => item.slot === slot);
        return (
          <TabsContent key={slot} value={slot} className="grid gap-6">
            <Group
              title="Базовые"
              note="Для всех и бесплатно"
              items={items.filter((item) => item.award === null)}
              person={person}
              onWear={onWear}
            />
            {slot === "outfit" && (
              <Swatches
                legend="Цвет"
                name="color"
                options={SHIRTS}
                value={person.look.color as Character["color"]}
                paint={lookColor}
                onChoose={(key) => onWear({ slot: "color", key })}
              />
            )}
            <Group
              title="Особые"
              note="Приходят вместе с наградой"
              items={items.filter((item) => item.award !== null)}
              person={person}
              onWear={onWear}
            />
          </TabsContent>
        );
      })}
    </Tabs>
  );
}

function Group({
  title,
  note,
  items,
  person,
  onWear,
}: {
  title: string;
  note: string;
  items: Clothing[];
  person: Person;
  onWear: Wear;
}) {
  return (
    <section>
      <h3 className="mb-2.5 text-[0.9375rem] font-medium">
        {title}
        <span className="ml-2 font-normal text-muted-foreground">{note}</span>
      </h3>
      {/* One full row, or pairs on a phone, where an odd last item takes the whole width. */}
      <ul className="grid gap-2.5 max-sm:grid-cols-2 max-sm:[&>li:last-child:nth-child(odd)]:col-span-2 sm:auto-cols-fr sm:grid-flow-col">
        {items.map((item) => (
          <li key={item.key}>
            <ClothingTile
              item={item}
              person={person}
              onWear={() => onWear(item)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
