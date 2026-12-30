"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FeedMessage } from "./feed-message";
import { FeedQuery } from "./feed-query";
import { FeedScroller } from "./feed-scroller";
import { funQuery } from "./queries";

export function FunFeed({
  shown,
  onOpenLearning,
}: {
  shown: boolean;
  onOpenLearning: () => void;
}) {
  const learningButton = (
    <Button size="lg" className="h-11 px-6" onClick={onOpenLearning}>
      Перейти к обучению
    </Button>
  );
  return (
    <FeedQuery query={useQuery(funQuery)}>
      {(videos) =>
        videos.length === 0 ? (
          <FeedMessage title="Весёлых видео пока нет">
            {learningButton}
          </FeedMessage>
        ) : (
          <FeedScroller
            videos={videos}
            shown={shown}
            end={
              <FeedMessage
                title="На сегодня веселье закончилось"
                description="Хотите узнать что-то новое для своей должности?"
              >
                {learningButton}
              </FeedMessage>
            }
          />
        )
      }
    </FeedQuery>
  );
}
