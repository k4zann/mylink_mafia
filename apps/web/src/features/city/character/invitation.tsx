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
) => ({
  name: "",
  appearance: { hair, hair_color, skin },
  look: { outfit: "tshirt", accessory: "none", color },
});

const EXAMPLES = [
  crowd("curly", "#2b211d", "#a56f48", "coral"),
  crowd("long", "#c98d4b", "#f3cfae", "blue"),
  crowd("short", "#6b4226", "#e8b98f", "green"),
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
    text: "Линки за работу станут чем-то настоящим, например кофе от компании",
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
