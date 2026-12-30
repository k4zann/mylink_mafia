"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FeedMessage } from "./feed-message";
import { FeedQuery } from "./feed-query";
import { FeedScroller } from "./feed-scroller";
import { funQuery } from "./queries";

export function FunFeed() {
  const learningLink = (
    <Link
      href="/learning"
      className={cn(buttonVariants({ size: "lg" }), "h-11 px-6")}
    >
      Перейти к обучению
    </Link>
  );
  return (
    <FeedQuery query={useQuery(funQuery)}>
      {(videos) =>
        videos.length === 0 ? (
          <FeedMessage title="Весёлых видео пока нет">
            {learningLink}
          </FeedMessage>
        ) : (
          <FeedScroller
            videos={videos}
            end={
              <FeedMessage
                title="На сегодня веселье закончилось"
                description="Хотите узнать что-то новое для своей должности?"
              >
                {learningLink}
              </FeedMessage>
            }
          />
        )
      }
    </FeedQuery>
  );
}
