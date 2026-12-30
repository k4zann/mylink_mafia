import {
  CoffeeIcon,
  HeartHandshakeIcon,
  type LucideIcon,
  UsersRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Person } from "../api";
import { Avatar } from "../avatar";
import { MAIN_BUTTON, Panel } from "../home/parts";

const crowd = (
  hair: Person["appearance"]["hair"],
  hair_color: string,
  skin: string,
  color: string,
): Pick<Person, "name" | "appearance" | "look"> => ({
  name: "",
  appearance: { hair, hair_color, skin, face: "smile", scarf_color: "" },
  look: { outfit: "tshirt", accessories: ["badge"], color, pants: "#3b4654" },
});

const EXAMPLES = [
  crowd("curly", "#2b211d", "#c98d63", "#e58a5f"),
  crowd("long", "#8a5a35", "#f3cdaa", "#5b8fc7"),
  crowd("short", "#5b3d2a", "#eabb92", "#6fae7a"),
];

const REASONS: { icon: LucideIcon; text: string }[] = [
  {
    icon: UsersRoundIcon,
    text: "Вы появитесь в городе, а администратор добавит вас в команду",
  },
  {
    icon: HeartHandshakeIcon,
    text: "Сможете благодарить и поздравлять коллег",
  },
  {
    icon: CoffeeIcon,
    text: "Ваша работа приближает общую цель, например обед для всей компании",
  },
];

/** For people who can only look around: why and where to make a character. */
export function Invitation({
  title = "Создайте персонажа",
  children,
  className,
}: {
  title?: string;
  /** What this page will show afterwards. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Panel
      aria-labelledby="invitation"
      className={cn(
        "flex flex-col items-center justify-center py-8 text-center sm:px-8 sm:py-10",
        className,
      )}
    >
      <div className="flex items-end" aria-hidden>
        {EXAMPLES.map((person, index) => (
          <Avatar
            key={person.look.color}
            person={person}
            className={cn(
              "rounded-full ring-4 ring-card",
              index === 1 ? "z-10 -mx-4 size-28" : "size-20",
            )}
          />
        ))}
      </div>
      <h2
        id="invitation"
        className="mt-5 text-2xl leading-tight font-semibold tracking-tight text-balance"
      >
        {title}
      </h2>
      <p className="mt-2 max-w-sm text-balance text-muted-foreground">
        {children}
      </p>
      <ul className="mt-6 grid max-w-sm gap-3 text-left text-[0.9375rem]">
        {REASONS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted">
              <Icon className="size-4.5" aria-hidden />
            </span>
            {text}
          </li>
        ))}
      </ul>
      <Link
        href="/city/character"
        className={cn(
          buttonVariants({ variant: "brand" }),
          MAIN_BUTTON,
          "mt-7 h-12 w-full max-w-sm px-6 text-base",
        )}
      >
        Создать персонажа
      </Link>
    </Panel>
  );
}
