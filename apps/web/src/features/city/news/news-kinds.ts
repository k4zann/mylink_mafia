import {
  AwardIcon,
  CakeIcon,
  CrownIcon,
  HeartHandshakeIcon,
  type LucideIcon,
  MegaphoneIcon,
  PartyPopperIcon,
  ShoppingBagIcon,
  SproutIcon,
  TargetIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { City, NewsDay } from "../api";
import { GOAL_HREF, personHref, teamHref } from "../panels/address";

export type NewsItem = NewsDay["items"][number];
type Kind = NewsItem["kind"];

/** The icon's disc: a pale background and a dark sign of the same colour. */
export const NEWS_KINDS: Record<Kind, { icon: LucideIcon; colors: string }> = {
  goal: { icon: TargetIcon, colors: "bg-[#e0f0ff] text-[#0062b3]" },
  birthday: { icon: CakeIcon, colors: "bg-[#ffe9e4] text-[#b23a22]" },
  anniversary: { icon: PartyPopperIcon, colors: "bg-[#ffe9e4] text-[#b23a22]" },
  employee_of_month: { icon: CrownIcon, colors: "bg-[#fff1cf] text-[#855a00]" },
  company: { icon: MegaphoneIcon, colors: "bg-[#e0f0ff] text-[#0062b3]" },
  newcomer: { icon: SproutIcon, colors: "bg-[#def5e7] text-[#11643a]" },
  team: { icon: UsersRoundIcon, colors: "bg-[#ece7fc] text-[#5a3fb0]" },
  purchase: { icon: ShoppingBagIcon, colors: "bg-[#ece7fc] text-[#5a3fb0]" },
  award: { icon: AwardIcon, colors: "bg-[#fff1cf] text-[#855a00]" },
  thanks: { icon: HeartHandshakeIcon, colors: "bg-[#ffe4ee] text-[#ab2a5b]" },
};

export const isOccasion = (kind: Kind) =>
  kind === "birthday" || kind === "anniversary";

/** What an item opens in the city. Company news and birthdays open nothing. */
export function newsLink(
  item: Pick<NewsItem, "kind" | "person_id" | "team_id">,
  teams: Pick<City["teams"][number], "id" | "key">[],
): { href: string; label: string } | null {
  switch (item.kind) {
    case "goal":
      return { href: GOAL_HREF, label: "Открыть цель" };
    case "team":
    case "purchase":
    case "award": {
      const team = teams.find(({ id }) => id === item.team_id);
      return team
        ? { href: teamHref(team.key), label: "Показать в городе" }
        : null;
    }
    case "newcomer":
    case "employee_of_month":
      return item.person_id === null
        ? null
        : {
            href: personHref(item.person_id),
            label:
              item.kind === "newcomer" ? "Познакомиться" : "Показать в городе",
          };
    default:
      return null;
  }
}
