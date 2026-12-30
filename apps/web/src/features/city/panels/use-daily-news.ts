import { useEffect, useRef } from "react";
import type { City } from "../api";
import type { CityPanel } from "./address";
import { NEWS_HREF } from "./address";
import { useGoTo } from "./navigation";
import { cityDay, rememberNewsClosed, wasNewsClosed } from "./news-day";

/**
 * Opens the news on the first visit of the city's day, when no other panel is open.
 * After it is closed, or another panel takes its place, it waits for the next day.
 */
export function useDailyNews(city: City, panel: CityPanel | null) {
  const goTo = useGoTo();
  const day = cityDay(city.now);
  const viewer = city.viewer_id;
  const isNews = panel?.kind === "news";

  const open = useRef(() => {});
  useEffect(() => {
    open.current = () => {
      // Replaces the address: Back leaves the city instead of opening the news again.
      if (!panel && !wasNewsClosed(viewer, day))
        goTo(NEWS_HREF, { replace: true });
    };
  });

  const wasOpen = useRef(isNews);
  useEffect(() => {
    if (wasOpen.current && !isNews) rememberNewsClosed(viewer, day);
    wasOpen.current = isNews;
  }, [isNews, viewer, day]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a visit and a new day open it
  useEffect(() => open.current(), [day]);
}
