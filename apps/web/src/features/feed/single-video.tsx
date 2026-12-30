"use client";

import { useQuery } from "@tanstack/react-query";
import { FeedQuery } from "./feed-query";
import { FeedScroller } from "./feed-scroller";
import { videoQuery } from "./queries";

export function SingleVideo({ id }: { id: number }) {
  return (
    <FeedQuery query={useQuery(videoQuery(id))}>
      {(video) => <FeedScroller videos={[video]} />}
    </FeedQuery>
  );
}
