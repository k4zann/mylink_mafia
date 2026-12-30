"use client";

import { CheckIcon, ThumbsUpIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  cityActions,
  type Team,
  type TeamDetails,
  useCityAction,
} from "../api";
import { Links } from "../links";
import { plural } from "../statuses";
import { linksText } from "./city-view";
import { MainButton } from "./look";
import { useLowerSheet } from "./panel";
import { ShopPicture } from "./shop-picture";

type Shop = TeamDetails["shop"];

export function TeamShop({
  shop,
  team,
  own,
}: {
  shop: Shop;
  team: Team;
  own: boolean;
}) {
  const [bought, setBought] = useState<string | null>(null);
  const vote = useCityAction(cityActions.vote, { quiet: true });
  const purchase = useCityAction(cityActions.purchase);
  const lowerSheet = useLowerSheet();
  const winner = shop.items.find((item) => item.key === shop.winner);
  const forSale = shop.items
    .filter((item) => !item.owned)
    .sort((a, b) => b.votes - a.votes || a.price - b.price);
  const owned = shop.items.filter((item) => item.owned);

  function buy() {
    if (!winner) return;
    purchase.mutate(winner.key, {
      onSuccess: () => {
        setBought(winner.name);
        // On a phone the panel hides the office where the item has appeared.
        lowerSheet();
      },
    });
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-2xl bg-muted p-4" aria-live="polite">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[0.9375rem] font-semibold">
              {winner
                ? `Выбрали: ${winner.name.toLowerCase()}`
                : bought
                  ? `${bought} уже в офисе`
                  : "Выбираем покупку вместе"}
            </p>
            <p className="text-muted-foreground">
              {bought && !winner
                ? "Можно выбирать следующую покупку"
                : hint(shop, team, own, winner?.price)}
            </p>
          </div>
          <Votes voted={shop.voted} voters={shop.voters} />
        </div>
        {own && winner && shop.can_buy && (
          <MainButton pending={purchase.isPending} onClick={buy}>
            Купить за {linksText(winner.price)}
          </MainButton>
        )}
      </div>
      <p className="px-1 text-muted-foreground">
        Покупки украшают офис команды в городе.
      </p>
      <ul>
        {forSale.map((item) => {
          const mine = item.key === shop.my_vote;
          return (
            <li key={item.key} className="flex items-center gap-3 py-2">
              <ShopPicture item={item.key} />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-medium">
                  {item.name}
                </span>
                <Links amount={item.price} className="text-muted-foreground" />
              </span>
              {shop.can_vote ? (
                <Button
                  variant={mine ? "brand" : "secondary"}
                  aria-pressed={mine}
                  aria-label={`${item.name}: ${mine ? "ваш голос здесь" : "отдать голос"}, ${votesText(item.votes)}`}
                  disabled={vote.isPending || purchase.isPending}
                  onClick={() => {
                    if (mine) return;
                    setBought(null);
                    vote.mutate(item.key);
                  }}
                  className={cn(
                    "h-10 min-w-16 gap-2 rounded-full text-base font-semibold tabular-nums",
                    mine && "text-white",
                  )}
                >
                  {vote.isPending && vote.variables === item.key ? (
                    <Spinner aria-hidden />
                  ) : (
                    <ThumbsUpIcon aria-hidden />
                  )}
                  {item.votes}
                </Button>
              ) : (
                <span className="flex items-center gap-2 pr-2 text-base text-muted-foreground tabular-nums">
                  <ThumbsUpIcon className="size-4" aria-hidden />
                  <span aria-hidden>{item.votes}</span>
                  <span className="sr-only">{votesText(item.votes)}</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {owned.length > 0 && (
        <section className="border-t pt-3">
          <h3 className="mb-1 text-muted-foreground">Уже в здании</h3>
          <ul>
            {owned.map((item) => (
              <li key={item.key} className="flex items-center gap-3 py-2">
                <ShopPicture item={item.key} />
                <span className="flex-1 text-[0.9375rem] font-medium">
                  {item.name}
                </span>
                <CheckIcon className="mr-2 size-5 text-[#157a42]" aria-hidden />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const votesText = (votes: number) =>
  plural(votes, "голос", "голоса", "голосов");

/** Why the team can or cannot buy now. */
function hint(shop: Shop, team: Team, own: boolean, price?: number): string {
  if (!own) return "Голосуют участники команды";
  if (price !== undefined)
    return shop.can_buy
      ? "Купить может любой участник"
      : `Не хватает: ${linksText(price - team.links)}. Их приносят цели`;
  const left = shop.voters - shop.voted;
  if (shop.my_vote)
    return `Ждём ещё ${plural(left, "голос", "голоса", "голосов")}`;
  return "Отдайте голос за один предмет";
}

function Votes({ voted, voters }: { voted: number; voters: number }) {
  return (
    <span
      role="img"
      aria-label={`Проголосовали ${voted} из ${voters}`}
      title={`Проголосовали ${voted} из ${voters}`}
      className="flex shrink-0 gap-1.5 pt-1.5"
    >
      {Array.from({ length: voters }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: identical dots
          key={index}
          className={cn(
            "size-2 rounded-full",
            index < voted ? "bg-brand" : "bg-[#c6d2e2]",
          )}
        />
      ))}
    </span>
  );
}
