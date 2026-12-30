"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FeedMessage } from "./feed-message";
import { FeedQuery } from "./feed-query";
import { FeedScroller } from "./feed-scroller";
import { LearningSearch } from "./learning-search";
import { type LearningFilters, learningQuery } from "./queries";

export function LearningFeed({ shown }: { shown: boolean }) {
  const [filters, setFilters] = useState<LearningFilters>({});
  const filtered = Object.keys(filters).length > 0;
  return (
    <>
      <LearningSearch filters={filters} onChange={setFilters} />
      <FeedQuery query={useQuery(learningQuery(filters))}>
        {(videos) =>
          videos.length > 0 ? (
            <FeedScroller
              key={JSON.stringify(filters)}
              videos={videos}
              shown={shown}
              endless
            />
          ) : filtered ? (
            <FeedMessage
              title="Ничего не нашлось"
              description="Попробуйте другие слова, тему или должность."
            >
              <Button className="h-11" onClick={() => setFilters({})}>
                Показать мою ленту
              </Button>
            </FeedMessage>
          ) : (
            <FeedMessage title="Обучающих видео пока нет" />
          )
        }
      </FeedQuery>
    </>
  );
}
